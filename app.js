/* ==========================================================================
   Aurora — premium music player (vanilla JS)
   Features: playback, queue navigation, seeking, volume, shuffle/repeat,
   favorites, local file import (IndexedDB), play tracking + listening stats.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------- helpers ------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (str = '') =>
    String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  const fmtClock = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };
  const fmtLong = (seconds) => {
    const total = Math.max(0, Math.round(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.round((total % 3600) / 60);
    return h ? `${h}h ${m}m` : `${m}m`;
  };
  const artMarkup = (track, fallbackClass = '') => (track.art
    ? `<img class="art-img" src="${track.art}" alt="" loading="lazy" decoding="async">`
    : `<span class="${fallbackClass}">${esc(initialsOf(track))}</span>`);

  const paintArt = (el, track) => {
    if (!el) return;
    let img = el.querySelector('img.art-img');
    if (track && track.art) {
      if (!img) {
        img = document.createElement('img');
        img.className = 'art-img';
        img.alt = '';
        img.loading = 'lazy';
        el.prepend(img);
      }
      if (img.getAttribute('src') !== track.art) img.src = track.art;
      el.classList.add('has-art');
    } else {
      if (img) img.remove();
      el.classList.remove('has-art');
    }
  };

  const initialsOf = (track) => {
    const words = String(track.title || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
    return ((words[0] || '?')[0] + (words[1] ? words[1][0] : '')).toUpperCase();
  };

  /* ------------------------------- storage ------------------------------- */
  const KEY = {
    favorites: 'aurora:favorites:v1',
    stats: 'aurora:stats:v1',
    prefs: 'aurora:prefs:v1'
  };
  const load = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  };
  const save = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage full / blocked */ }
  };

  /* ------------------------------ local DB ------------------------------- */
  const DB_NAME = 'aurora-library';
  const STORE = 'tracks';
  const openDB = () =>
    new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  const dbRequest = (mode, fn) =>
    openDB().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, mode);
          const request = fn(tx.objectStore(STORE));
          tx.oncomplete = () => resolve(request ? request.result : undefined);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        })
    );

  /* -------------------------------- state -------------------------------- */
  const state = {
    tracks: [],
    localTracks: [],
    favorites: new Set(load(KEY.favorites, [])),
    stats: Object.assign({ plays: {}, history: [], seconds: 0 }, load(KEY.stats, {})),
    prefs: Object.assign({ volume: 0.8, shuffle: false, repeat: 'off' }, load(KEY.prefs, {})),
    durations: {},
    view: 'library',
    query: '',
    currentId: null,
    playing: false,
    muted: false,
    countedFor: null,
    lastVolume: 0.8
  };
  if (!Array.isArray(state.stats.history)) state.stats.history = [];
  if (typeof state.stats.plays !== 'object' || state.stats.plays === null) state.stats.plays = {};
  if (!Array.isArray(state.stats.history)) state.stats.history = [];

  const audio = new Audio();
  audio.preload = 'metadata';
  audio.volume = state.prefs.volume;
  state.lastVolume = state.prefs.volume || 0.8;

  const getTrack = (id) => state.tracks.find((t) => t.id === id) || null;
  const palette = [
    ['#8b5cf6', '#f472b6'], ['#0ea5e9', '#8b5cf6'], ['#f59e0b', '#ef4444'],
    ['#22c55e', '#0ea5e9'], ['#f43f5e', '#7c3aed'], ['#14b8a6', '#6366f1']
  ];

  /* ------------------------------- render -------------------------------- */
  function visibleTracks() {
    let list = state.tracks;
    if (state.view === 'favorites') {
      list = list.filter((t) => state.favorites.has(t.id));
    } else if (state.view === 'recent') {
      const seen = new Set();
      const ordered = [];
      for (const entry of state.stats.history) {
        if (seen.has(entry.id)) continue;
        const track = getTrack(entry.id);
        if (track) { ordered.push(track); seen.add(entry.id); }
      }
      list = ordered;
    }
    const q = state.query.trim().toLowerCase();
    if (q) {
      list = list.filter((t) =>
        `${t.title} ${t.artist} ${t.album || ''} ${t.genre || ''}`.toLowerCase().includes(q)
      );
    }
    return list;
  }

  function trackRow(track, index) {
    const isCurrent = state.currentId === track.id;
    const isFav = state.favorites.has(track.id);
    const plays = state.stats.plays[track.id] || 0;
    const duration = track.duration || state.durations[track.id];
    return `
      <div class="track ${isCurrent ? 'is-current' : ''} ${isCurrent && state.playing ? 'is-playing' : ''}"
           role="listitem" tabindex="0" data-id="${track.id}" aria-label="${esc(track.title)} by ${esc(track.artist)}">
        <div class="track-lead">
          <span class="track-num">${String(index + 1).padStart(2, '0')}</span>
          <span class="lead-play">${icon(isCurrent && state.playing ? 'pause' : 'play')}</span>
          <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
        </div>
        <div class="art ${track.art ? 'has-art' : ''}" style="--c1:${track.c1};--c2:${track.c2}">${artMarkup(track)}</div>
        <div class="track-meta">
          <span class="track-title">${esc(track.title)}</span>
          <span class="track-sub">${esc(track.artist)}${track.album ? ' · ' + esc(track.album) : ''}${track.local ? ' · local file' : ''}</span>
        </div>
        <div class="track-plays" title="${plays} play${plays === 1 ? '' : 's'}">${icon('chart')}<span>${plays}</span></div>
        <span class="dur">${fmtClock(duration)}</span>
        <button class="fav ${isFav ? 'is-fav' : ''}" data-fav="${track.id}"
                aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}"
                title="${isFav ? 'Remove from favorites' : 'Add to favorites'}">
          ${icon(isFav ? 'heart-filled' : 'heart')}
        </button>
        ${track.local ? `<button class="del" data-del="${track.id}" title="Remove from library" aria-label="Remove ${esc(track.title)}">${icon('trash')}</button>` : ''}
      </div>`;
  }

  function renderList() {
    const list = visibleTracks();
    const container = $('#trackList');

    if (!list.length) {
      let title = 'No tracks match your search';
      let body = 'Try a different title, artist or album.';
      let action = '';
      if (state.query) {
        title = `No results for “${esc(state.query)}”`;
        body = 'Check the spelling or clear the search to see everything again.';
        action = `<button class="btn btn-soft" data-clear-search>Clear search</button>`;
      } else if (state.view === 'favorites') {
        title = 'No favorites yet';
        body = 'Tap the heart on any song and it will show up here, ready to play.';
        action = `<button class="btn btn-soft" data-goto="library">Browse library</button>`;
      } else if (state.view === 'recent') {
        title = 'Nothing played yet';
        body = 'Your listening history appears here as soon as you press play.';
        action = `<button class="btn btn-soft" data-goto="library">Browse library</button>`;
      } else {
        title = 'Your library is empty';
        body = 'Add your own audio files to start listening.';
        action = `<button class="btn" data-add>${icon('plus')}<span>Add songs</span></button>`;
      }
      container.innerHTML = `
        <div class="empty">
          ${icon('music')}
          <h3>${title}</h3>
          <p>${body}</p>
          ${action}
        </div>`;
      return;
    }

    container.innerHTML = list.map(trackRow).join('');
  }

  function renderHero() {
    const featured = getTrack('track-6') || state.tracks[0];
    if (!featured) return;
    const isFav = state.favorites.has(featured.id);
    const isCurrent = state.currentId === featured.id;
    $('#hero').innerHTML = `
      <div class="hero-art ${featured.art ? 'has-art' : ''}" style="--c1:${featured.c1};--c2:${featured.c2}">
        ${artMarkup(featured, 'hero-initials')}
      </div>
      <div class="hero-text">
        <span class="eyebrow">Featured · ${esc(featured.genre || 'New release')}</span>
        <h1>${esc(featured.title)}</h1>
        <p>${esc(featured.artist)} — from the album “${esc(featured.album || 'Single')}”. A hand-picked session to set the tone of your day.</p>
        <div class="hero-actions">
          <button class="btn" data-hero-play>${icon('play')}<span>${isCurrent && state.playing ? 'Pause' : 'Play now'}</span></button>
          <button class="btn-ghost ${isFav ? 'is-fav' : ''}" data-hero-fav>
            ${icon(isFav ? 'heart-filled' : 'heart')}<span>${isFav ? 'Saved' : 'Save'}</span>
          </button>
        </div>
        <div class="hero-meta">
          <span>${icon('music')}${state.tracks.length} tracks</span>
          <span>${icon('heart')}${state.favorites.size} favorites</span>
          <span>${icon('chart')}${Object.values(state.stats.plays).reduce((a, b) => a + b, 0)} plays</span>
        </div>
      </div>`;
  }

  function renderStats() {
    const plays = Object.values(state.stats.plays).reduce((a, b) => a + b, 0);
    let topId = null;
    let topCount = 0;
    for (const [id, count] of Object.entries(state.stats.plays)) {
      if (count > topCount) { topCount = count; topId = id; }
    }
    const topTrack = topId ? getTrack(topId) : null;

    $('#statTime').textContent = fmtLong(state.stats.seconds || 0);
    $('#statPlays').textContent = plays;
    $('#statTracks').textContent = state.tracks.length;
    $('#statFavs').textContent = state.favorites.size;
    $('#statTop').textContent = topTrack ? `${topTrack.title} · ${topCount}×` : '—';
    $('#countLibrary').textContent = state.tracks.length;
    $('#countFavorites').textContent = state.favorites.size;
  }

  function cardHTML(track) {
    const isCurrent = state.currentId === track.id;
    const isFav = state.favorites.has(track.id);
    return `
      <article class="card ${isCurrent ? 'is-current' : ''}" data-id="${track.id}" tabindex="0" role="button"
               aria-label="${esc(track.title)} by ${esc(track.artist)}">
        <div class="card-art ${track.art ? 'has-art' : ''}" style="--c1:${track.c1};--c2:${track.c2}">
          ${artMarkup(track, 'card-initials')}
          <span class="card-play">${icon(isCurrent && state.playing ? 'pause' : 'play')}</span>
          <button class="fav card-fav ${isFav ? 'is-fav' : ''}" data-fav="${track.id}"
                  aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}">
            ${icon(isFav ? 'heart-filled' : 'heart')}
          </button>
        </div>
        <div class="card-meta">
          <span class="card-title">${esc(track.title)}</span>
          <span class="card-sub">${esc(track.artist)}</span>
        </div>
      </article>`;
  }

  function renderCategories() {
    const wrap = $('#categories');
    if (!wrap) return;
    const show = state.view === 'library' && !state.query.trim();
    wrap.hidden = !show;
    if (!show) {
      wrap.innerHTML = '';
      return;
    }
    wrap.innerHTML = (window.CATEGORIES || []).map((cat) => {
      const list = state.tracks.filter((t) => t.category === cat.id);
      if (!list.length) return '';
      return `
        <section class="cat" aria-label="${esc(cat.name)}">
          <div class="cat-head">
            <div class="cat-title">
              <h3>${esc(cat.name)}</h3>
              <p>${esc(cat.tagline)}</p>
            </div>
            <button class="cat-play" data-cat-play="${cat.id}">
              ${icon('play')}<span>Play all</span>
            </button>
          </div>
          <div class="cat-row">${list.map(cardHTML).join('')}</div>
        </section>`;
    }).join('');
  }

  function renderViewHead() {
    const list = visibleTracks();
    const map = {
      library: ['Your library', 'All tracks in your collection'],
      favorites: ['Favorites', 'The songs you keep coming back to'],
      recent: ['Recently played', 'Your listening history, newest first']
    };
    const [title, sub] = map[state.view] || map.library;
    $('#viewTitle').textContent = title;
    $('#viewSub').textContent = state.query
      ? `${list.length} result${list.length === 1 ? '' : 's'} for “${state.query}”`
      : `${list.length} track${list.length === 1 ? '' : 's'} · ${sub.toLowerCase()}`;

    $$('.nav-item, .mnav-item').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.view === state.view);
    });
  }

  function syncPlayerUI() {
    const track = getTrack(state.currentId);
    const playing = state.playing;

    $$('.card').forEach((card) => {
      const id = card.dataset.id;
      const active = id === state.currentId;
      const fav = state.favorites.has(id);
      card.classList.toggle('is-current', active);
      const playBtn = card.querySelector('.card-play');
      if (playBtn) playBtn.innerHTML = icon(active && playing ? 'pause' : 'play');
      const heart = card.querySelector('.card-fav');
      if (heart) {
        heart.classList.toggle('is-fav', fav);
        heart.innerHTML = icon(fav ? 'heart-filled' : 'heart');
        heart.setAttribute('aria-label', fav ? 'Remove from favorites' : 'Add to favorites');
      }
    });

    $('#npTitle').textContent = track ? track.title : 'Nothing playing';
    $('#npArtist').textContent = track ? `${track.artist}${track.album ? ' · ' + track.album : ''}` : 'Pick a track to begin';
    $('#npInitials').textContent = track ? initialsOf(track) : '—';
    $('#npArt').style.setProperty('--c1', track ? track.c1 : '#8b5cf6');
    $('#npArt').style.setProperty('--c2', track ? track.c2 : '#f472b6');
    paintArt($('#npArt'), track);

    const favBtn = $('#npFav');
    favBtn.disabled = !track;
    const isFav = track ? state.favorites.has(track.id) : false;
    favBtn.classList.toggle('is-fav', isFav);
    favBtn.innerHTML = icon(isFav ? 'heart-filled' : 'heart');

    $('#playBtn').innerHTML = icon(playing ? 'pause' : 'play');
    $('#playBtn').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    document.body.classList.toggle('is-playing', playing);

    $('#shuffleBtn').classList.toggle('is-active', state.prefs.shuffle);
    const repeat = state.prefs.repeat;
    const repeatBtn = $('#repeatBtn');
    repeatBtn.classList.toggle('is-active', repeat !== 'off');
    repeatBtn.innerHTML = icon(repeat === 'one' ? 'repeat-one' : 'repeat');
    repeatBtn.title = repeat === 'one' ? 'Repeat one' : repeat === 'all' ? 'Repeat all' : 'Repeat off';

    $('#muteBtn').innerHTML = icon(state.muted || audio.volume === 0 ? 'mute' : 'volume');

    document.title = playing && track ? `${track.title} · ${track.artist} — Aurora` : 'Aurora — Premium Music Player';

    if (nowIsOpen()) syncNowPlaying();
  }

  function setRangeFill(input, percent) {
    input.style.setProperty('--p', `${Math.max(0, Math.min(100, percent))}%`);
  }

  function updateProgress() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : (state.durations[state.currentId] || 0);
    const current = audio.currentTime || 0;
    const percent = duration > 0 ? (current / duration) * 100 : 0;
    const seek = $('#seek');
    if (document.activeElement !== seek) seek.value = String(Math.round(percent * 10));
    setRangeFill(seek, percent);
    $('#curTime').textContent = fmtClock(current);
    $('#durTime').textContent = duration ? fmtClock(duration) : '0:00';

    const nowSeek = $('#nowSeek');
    if (nowSeek) {
      if (document.activeElement !== nowSeek) nowSeek.value = String(Math.round(percent * 10));
      setRangeFill(nowSeek, percent);
      $('#nowCur').textContent = fmtClock(current);
      $('#nowDur').textContent = duration ? fmtClock(duration) : '0:00';
    }
  }

  function renderAll() {
    renderViewHead();
    renderList();
    renderCategories();
    renderHero();
    renderStats();
    syncPlayerUI();
    updateProgress();
  }

  /* -------------------------------- toast -------------------------------- */
  let toastTimer = null;
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
  }

  /* ------------------------------ playback ------------------------------- */
  function playTrack(id, opts) {
    const options = opts || {};
    const track = getTrack(id);
    if (!track) return;

    if (state.currentId !== id) {
      state.currentId = id;
      state.countedFor = null;
      audio.src = track.src;
      updateProgress();
    }
    syncPlayerUI();
    renderList();
    renderHero();

    if (!options.pause) {
      const promise = audio.play();
      if (promise && promise.catch) {
        promise.catch((err) => {
          state.playing = false;
          syncPlayerUI();
          renderList();
          toast(err && err.name === 'NotAllowedError'
            ? 'Tap play to start the audio.'
            : 'Could not play this track — check your connection.');
        });
      }
    } else {
      audio.pause();
    }
  }

  function togglePlay() {
    if (!state.currentId) {
      const first = visibleTracks()[0] || state.tracks[0];
      if (first) playTrack(first.id);
      return;
    }
    if (audio.paused) {
      const promise = audio.play();
      if (promise && promise.catch) promise.catch(() => toast('Could not play this track.'));
    } else {
      audio.pause();
    }
  }

  function step(direction) {
    const list = visibleTracks();
    const pool = list.length ? list : state.tracks;
    if (!pool.length) return;
    const index = pool.findIndex((t) => t.id === state.currentId);

    if (state.prefs.shuffle && pool.length > 1) {
      let candidate = pool[Math.floor(Math.random() * pool.length)];
      let guard = 0;
      while (candidate.id === state.currentId && guard < 12) {
        candidate = pool[Math.floor(Math.random() * pool.length)];
        guard += 1;
      }
      playTrack(candidate.id);
      return;
    }

    const nextIndex = index === -1
      ? 0
      : (index + direction + pool.length) % pool.length;
    playTrack(pool[nextIndex].id);
  }

  function previous() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      updateProgress();
      return;
    }
    step(-1);
  }

  function countPlay(id) {
    if (!id || state.countedFor === id) return;
    state.countedFor = id;
    state.stats.plays[id] = (state.stats.plays[id] || 0) + 1;
    state.stats.history = [{ id, at: Date.now() }, ...state.stats.history.filter((h) => h.id !== id)].slice(0, 60);
    saveStats();
    renderStats();
    if (state.view === 'recent') renderList();
  }

  function saveStats() {
    save(KEY.stats, state.stats);
  }

  function savePrefs() {
    save(KEY.prefs, { volume: state.prefs.volume, shuffle: state.prefs.shuffle, repeat: state.prefs.repeat });
  }

  /* ----------------------------- media session --------------------------- */
  function syncMediaSession(track) {
    if (!('mediaSession' in navigator) || typeof window.MediaMetadata !== 'function') return;
    if (track) {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album || 'Aurora'
      });
    }
    navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
    const handlers = {
      play: () => audio.play(),
      pause: () => audio.pause(),
      previoustrack: previous,
      nexttrack: () => step(1),
      seekto: (details) => { if (typeof details.seekTime === 'number') audio.currentTime = details.seekTime; }
    };
    Object.entries(handlers).forEach(([action, handler]) => {
      try { navigator.mediaSession.setActionHandler(action, handler); } catch (err) { /* unsupported */ }
    });
  }

  /* ----------------------------- now playing ----------------------------- */
  const nowEl = () => $('#nowPlaying');
  const nowIsOpen = () => { const el = nowEl(); return !!el && el.classList.contains('is-open'); };

  function setVolume(value) {
    const volumeValue = Math.max(0, Math.min(1, value));
    audio.volume = volumeValue;
    state.muted = volumeValue === 0;
    state.prefs.volume = volumeValue;
    if (volumeValue > 0) state.lastVolume = volumeValue;

    ['#volume', '#nowVolume'].forEach((sel) => {
      const input = $(sel);
      if (!input) return;
      input.value = String(Math.round(volumeValue * 100));
      setRangeFill(input, volumeValue * 100);
    });
    const muteIcon = icon(volumeValue === 0 ? 'mute' : 'volume');
    $('#muteBtn').innerHTML = muteIcon;
    const nowMute = $('#nowMute');
    if (nowMute) nowMute.innerHTML = muteIcon;
    savePrefs();
  }

  function toggleMute() {
    if (audio.volume > 0) {
      state.lastVolume = audio.volume;
      setVolume(0);
    } else {
      setVolume(state.lastVolume || 0.8);
    }
  }

  function openNowPlaying() {
    if (!state.currentId) return;
    syncNowPlaying();
    updateProgress();
    nowEl().classList.add('is-open');
    nowEl().setAttribute('aria-hidden', 'false');
    document.body.classList.add('now-open');
  }

  function closeNowPlaying() {
    nowEl().classList.remove('is-open');
    nowEl().setAttribute('aria-hidden', 'true');
    document.body.classList.remove('now-open');
  }

  function nextTracks(limit) {
    const base = visibleTracks().length ? visibleTracks() : state.tracks;
    const index = base.findIndex((t) => t.id === state.currentId);
    const ordered = index === -1 ? base : [...base.slice(index + 1), ...base.slice(0, index)];
    return ordered.filter((t) => t.id !== state.currentId).slice(0, limit);
  }

  function syncNowPlaying() {
    const track = getTrack(state.currentId);
    if (!track) return;

    $('#nowArt').style.setProperty('--c1', track.c1);
    $('#nowArt').style.setProperty('--c2', track.c2);
    $('#nowBg').style.setProperty('--c1', track.c1);
    $('#nowBg').style.setProperty('--c2', track.c2);
    $('#nowInitials').textContent = initialsOf(track);
    paintArt($('#nowArt'), track);
    $('#nowBg').style.backgroundImage = track.art ? `url("${track.art}")` : '';
    $('#nowAlbum').textContent = track.album || 'Single';
    $('#nowTitle').textContent = track.title;
    $('#nowArtist').textContent = track.artist;
    $('#nowTags').innerHTML = [track.genre, track.year, track.local ? 'Local file' : null]
      .filter(Boolean)
      .map((tag) => `<span class="now-tag">${esc(tag)}</span>`)
      .join('');

    const isFav = state.favorites.has(track.id);
    const favBtn = $('#nowFav');
    favBtn.classList.toggle('is-fav', isFav);
    favBtn.innerHTML = `${icon(isFav ? 'heart-filled' : 'heart')}<span>${isFav ? 'Saved' : 'Save'}</span>`;

    $('#nowPlay').innerHTML = icon(state.playing ? 'pause' : 'play');
    $('#nowPlay').setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
    $('#nowShuffle').classList.toggle('is-active', state.prefs.shuffle);
    const repeat = state.prefs.repeat;
    $('#nowRepeat').classList.toggle('is-active', repeat !== 'off');
    $('#nowRepeat').innerHTML = icon(repeat === 'one' ? 'repeat-one' : 'repeat');
    $('#nowRepeat').title = repeat === 'one' ? 'Repeat one' : repeat === 'all' ? 'Repeat all' : 'Repeat off';

    $('#nowQueue').innerHTML = nextTracks(3)
      .map((t) => `
        <button class="q-item" data-id="${t.id}">
          <span class="q-art ${t.art ? 'has-art' : ''}" style="--c1:${t.c1};--c2:${t.c2}">${artMarkup(t)}</span>
          <span class="q-meta"><strong>${esc(t.title)}</strong><small>${esc(t.artist)}</small></span>
          <span class="q-play">${icon('play')}</span>
        </button>`)
      .join('');
  }

  /* ------------------------------- favorites ----------------------------- */
  function toggleFavorite(id) {
    if (!id) return;
    const wasFav = state.favorites.has(id);
    if (wasFav) state.favorites.delete(id);
    else state.favorites.add(id);
    save(KEY.favorites, Array.from(state.favorites));

    const track = getTrack(id);
    if (track) toast(wasFav ? `Removed “${track.title}” from favorites` : `Added “${track.title}” to favorites`);

    renderList();
    renderHero();
    renderStats();
    syncPlayerUI();
  }

  /* ------------------------------ add songs ------------------------------ */
  const fileInput = $('#fileInput');
  const openPicker = () => fileInput.click();

  async function importFiles(files) {
    const audioFiles = Array.from(files).filter((f) => (f.type && f.type.startsWith('audio/')) || /\.(mp3|wav|m4a|ogg|oga|flac|aac|opus|webm)$/i.test(f.name));
    if (!audioFiles.length) {
      toast('No audio files found in that selection.');
      return;
    }

    let added = 0;
    for (const file of audioFiles) {
      const cleaned = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const [c1, c2] = palette[state.localTracks.length % palette.length];
      const record = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleaned || 'Untitled track',
        artist: 'Your files',
        album: 'Local library',
        genre: 'Local',
        local: true,
        addedAt: Date.now(),
        c1,
        c2,
        blob: file
      };
      try {
        await dbRequest('readwrite', (store) => store.put(record));
        added += 1;
      } catch (err) {
        toast('Could not store that file (browser storage blocked).');
      }
    }

    if (added) {
      await loadLocalTracks();
      reconcileTracks();
      state.view = 'library';
      renderAll();
      toast(added === 1 ? 'Song added to your library' : `${added} songs added to your library`);
    }
    fileInput.value = '';
  }

  async function loadLocalTracks() {
    let records = [];
    try {
      records = await dbRequest('readonly', (store) => store.getAll());
    } catch (err) {
      records = [];
    }
    state.localTracks = (records || []).map((rec) => {
      let src = '';
      try { src = URL.createObjectURL(rec.blob); } catch (err) { src = ''; }
      return Object.assign({}, rec, { src, artist: rec.artist || 'Your files', album: rec.album || 'Local library' });
    }).filter((t) => t.src);
  }

  function reconcileTracks() {
    const locals = state.localTracks;
    state.tracks = [...window.CATALOG, ...locals];
  }

  async function removeLocalTrack(id) {
    const track = getTrack(id);
    if (!track || !track.local) return;
    try {
      await dbRequest('readwrite', (store) => store.delete(id));
    } catch (err) { /* ignore */ }
    if (state.currentId === id) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      state.currentId = null;
      state.playing = false;
    }
    if (track.src) URL.revokeObjectURL(track.src);
    await loadLocalTracks();
    reconcileTracks();
    state.favorites.delete(id);
    save(KEY.favorites, Array.from(state.favorites));
    renderAll();
    toast('Removed from library');
  }

  /* --------------------------- metadata preload -------------------------- */
  function preloadDurations() {
    const pending = state.tracks.filter((t) => !t.duration && !state.durations[t.id]);
    let cursor = 0;
    let active = 0;

    const pump = () => {
      while (active < 4 && cursor < pending.length) {
        const track = pending[cursor++];
        active += 1;
        const probe = new Audio();
        probe.preload = 'metadata';
        const done = () => {
          active -= 1;
          pump();
        };
        probe.onloadedmetadata = () => {
          if (Number.isFinite(probe.duration)) {
            state.durations[track.id] = probe.duration;
            const row = document.querySelector(`.track[data-id="${track.id}"] .dur`);
            if (row) row.textContent = fmtClock(probe.duration);
          }
          probe.removeAttribute('src');
          done();
        };
        probe.onerror = () => {
          probe.removeAttribute('src');
          done();
        };
        probe.src = track.src;
      }
    };
    pump();
  }

  /* --------------------------------- init -------------------------------- */
  function bindEvents() {
    // navigation
    $$('.nav-item, .mnav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view;
        renderViewHead();
        renderList();
        renderCategories();
        $('.main').scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // search
    $('#searchInput').addEventListener('input', (e) => {
      state.query = e.target.value;
      renderViewHead();
      renderList();
      renderCategories();
    });

    // add songs buttons
    ['#addSongsBtn', '#mAddBtn'].forEach((sel) => {
      const el = $(sel);
      if (el) el.addEventListener('click', openPicker);
    });
    fileInput.addEventListener('change', (e) => importFiles(e.target.files));

    // track list delegation
    $('#trackList').addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-fav]');
      if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.fav);
        return;
      }
      const delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        e.stopPropagation();
        removeLocalTrack(delBtn.dataset.del);
        return;
      }
      if (e.target.closest('[data-add]')) { openPicker(); return; }
      if (e.target.closest('[data-goto]')) {
        state.view = e.target.closest('[data-goto]').dataset.goto;
        renderViewHead();
        renderList();
        renderCategories();
        return;
      }
      if (e.target.closest('[data-clear-search]')) {
        state.query = '';
        $('#searchInput').value = '';
        renderViewHead();
        renderList();
        renderCategories();
        return;
      }
      const row = e.target.closest('.track');
      if (!row) return;
      const id = row.dataset.id;
      if (state.currentId === id) openNowPlaying();
      else playTrack(id);
    });

    $('#trackList').addEventListener('keydown', (e) => {
      const row = e.target.closest('.track');
      if (!row) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (state.currentId === row.dataset.id) openNowPlaying();
        else playTrack(row.dataset.id);
      }
    });

    // hero
    $('#hero').addEventListener('click', (e) => {
      const featured = getTrack('track-6') || state.tracks[0];
      if (!featured) return;
      if (e.target.closest('[data-hero-play]')) {
        if (state.currentId === featured.id) togglePlay();
        else playTrack(featured.id);
      }
      if (e.target.closest('[data-hero-fav]')) toggleFavorite(featured.id);
    });

    // "play all" / shuffle all
    $('#playAllBtn').addEventListener('click', () => {
      const list = visibleTracks();
      if (!list.length) return toast('Nothing to play here yet.');
      playTrack(list[0].id);
    });
    $('#shuffleAllBtn').addEventListener('click', () => {
      const list = visibleTracks();
      if (!list.length) return toast('Nothing to shuffle here yet.');
      state.prefs.shuffle = true;
      savePrefs();
      syncPlayerUI();
      playTrack(list[Math.floor(Math.random() * list.length)].id);
    });

    // transport
    $('#playBtn').addEventListener('click', togglePlay);
    $('#nextBtn').addEventListener('click', () => step(1));
    $('#prevBtn').addEventListener('click', previous);
    $('#shuffleBtn').addEventListener('click', () => {
      state.prefs.shuffle = !state.prefs.shuffle;
      savePrefs();
      syncPlayerUI();
      toast(state.prefs.shuffle ? 'Shuffle on' : 'Shuffle off');
    });
    $('#repeatBtn').addEventListener('click', () => {
      const order = ['off', 'all', 'one'];
      state.prefs.repeat = order[(order.indexOf(state.prefs.repeat) + 1) % order.length];
      savePrefs();
      syncPlayerUI();
      toast(`Repeat: ${state.prefs.repeat}`);
    });
    $('#npFav').addEventListener('click', () => toggleFavorite(state.currentId));
    $('#muteBtn').addEventListener('click', toggleMute);
    $('#npArt').addEventListener('click', openNowPlaying);

    // now playing page
    $('#nowClose').addEventListener('click', closeNowPlaying);
    $('#nowPlay').addEventListener('click', togglePlay);
    $('#nowPrev').addEventListener('click', previous);
    $('#nowNext').addEventListener('click', () => step(1));
    $('#nowShuffle').addEventListener('click', () => $('#shuffleBtn').click());
    $('#nowRepeat').addEventListener('click', () => $('#repeatBtn').click());
    $('#nowFav').addEventListener('click', () => toggleFavorite(state.currentId));
    $('#nowMute').addEventListener('click', toggleMute);
    $('#nowVolume').addEventListener('input', (e) => setVolume(Number(e.target.value) / 100));
    $('#nowQueue').addEventListener('click', (e) => {
      const item = e.target.closest('[data-id]');
      if (item) playTrack(item.dataset.id);
    });

    const nowSeek = $('#nowSeek');
    nowSeek.addEventListener('input', () => {
      const percent = Number(nowSeek.value) / 10;
      setRangeFill(nowSeek, percent);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        $('#nowCur').textContent = fmtClock((percent / 100) * audio.duration);
      }
    });
    nowSeek.addEventListener('change', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (Number(nowSeek.value) / 1000) * audio.duration;
      }
    });

    // language sections
    $('#categories').addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-fav]');
      if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.fav);
        return;
      }
      const catPlay = e.target.closest('[data-cat-play]');
      if (catPlay) {
        const first = state.tracks.find((t) => t.category === catPlay.dataset.catPlay);
        if (first) playTrack(first.id);
        return;
      }
      const card = e.target.closest('.card');
      if (!card) return;
      if (state.currentId === card.dataset.id) openNowPlaying();
      else playTrack(card.dataset.id);
    });
    $('#categories').addEventListener('keydown', (e) => {
      const card = e.target.closest('.card');
      if (!card || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      if (state.currentId === card.dataset.id) openNowPlaying();
      else playTrack(card.dataset.id);
    });

    // seeking
    const seek = $('#seek');
    seek.addEventListener('input', () => {
      const percent = Number(seek.value) / 10;
      setRangeFill(seek, percent);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        $('#curTime').textContent = fmtClock((percent / 100) * audio.duration);
      }
    });
    seek.addEventListener('change', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
      }
    });

    // volume
    $('#volume').addEventListener('input', (e) => setVolume(Number(e.target.value) / 100));

    // audio events
    audio.addEventListener('play', () => {
      state.playing = true;
      countPlay(state.currentId);
      syncPlayerUI();
      renderList();
      renderHero();
      syncMediaSession(getTrack(state.currentId));
      tick();
    });
    audio.addEventListener('pause', () => {
      state.playing = false;
      syncPlayerUI();
      renderList();
      renderHero();
      saveStats();
    });
    audio.addEventListener('loadedmetadata', () => {
      if (state.currentId && Number.isFinite(audio.duration)) {
        state.durations[state.currentId] = audio.duration;
      }
      updateProgress();
      const list = visibleTracks()[visibleTracks().findIndex((t) => t.id === state.currentId)];
      if (list) {
        const row = document.querySelector(`.track[data-id="${state.currentId}"] .dur`);
        if (row) row.textContent = fmtClock(audio.duration);
      }
    });
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', () => {
      if (state.prefs.repeat === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      const list = visibleTracks().length ? visibleTracks() : state.tracks;
      const index = list.findIndex((t) => t.id === state.currentId);
      const isLast = index === list.length - 1;
      if (isLast && state.prefs.repeat === 'off' && !state.prefs.shuffle) {
        audio.currentTime = 0;
        state.playing = false;
        updateProgress();
        syncPlayerUI();
        renderList();
        return;
      }
      step(1);
    });
    audio.addEventListener('error', () => {
      if (state.currentId) toast('This track could not be loaded.');
    });

    // keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nowIsOpen()) { closeNowPlaying(); return; }
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;

      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); audio.currentTime = Math.min((audio.currentTime || 0) + 5, audio.duration || 0); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); audio.currentTime = Math.max((audio.currentTime || 0) - 5, 0); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); $('#volume').value = String(Math.min(100, Number($('#volume').value) + 5)); $('#volume').dispatchEvent(new Event('input')); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); $('#volume').value = String(Math.max(0, Number($('#volume').value) - 5)); $('#volume').dispatchEvent(new Event('input')); }
      else if (e.key.toLowerCase() === 'm') { $('#muteBtn').click(); }
      else if (e.key.toLowerCase() === 'n') { step(1); }
      else if (e.key.toLowerCase() === 'p') { previous(); }
      else if (e.key === '/') { e.preventDefault(); $('#searchInput').focus(); }
    });

    // persist listening time periodically + on hide
    setInterval(() => { if (state.playing) saveStats(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (!state.playing) saveStats(); });
    window.addEventListener('beforeunload', saveStats);
  }

  /* rAF progress loop ------------------------------------------------------- */
  let rafId = null;
  function tick() {
    if (rafId) cancelAnimationFrame(rafId);
    const loop = () => {
      updateProgress();
      if (!audio.paused) rafId = requestAnimationFrame(loop);
      else rafId = null;
    };
    rafId = requestAnimationFrame(loop);
  }

  /* listening seconds accumulator ------------------------------------------ */
  let lastTickAt = 0;
  audio.addEventListener('play', () => { lastTickAt = performance.now(); });
  audio.addEventListener('pause', () => { lastTickAt = 0; });
  audio.addEventListener('seeking', () => { lastTickAt = performance.now(); });
  audio.addEventListener('timeupdate', () => {
    if (audio.paused || audio.seeking) return;
    const now = performance.now();
    const delta = (now - lastTickAt) / 1000;
    lastTickAt = now;
    if (delta > 0 && delta < 2) state.stats.seconds = (state.stats.seconds || 0) + delta;
  });

  async function init() {
    try {
      await loadLocalTracks();
    } catch (err) {
      state.localTracks = [];
    }
    reconcileTracks();

    $('#volume').value = String(Math.round(audio.volume * 100));
    setRangeFill($('#volume'), audio.volume * 100);
    if (!getTrack(state.currentId)) {
      const lastId = state.stats.history[0] && state.stats.history[0].id;
      const lastTrack = lastId ? getTrack(lastId) : null;
      if (lastTrack) {
        state.currentId = lastTrack.id;
        audio.src = lastTrack.src;
      }
    }

    bindEvents();
    renderAll();
    preloadDurations();
    syncMediaSession(getTrack(state.currentId));
  }

  /* ------------------------- public hooks (voice) ------------------------- */
  window.AuroraApp = {
    getTracks: () => state.tracks.map((t) => ({ id: t.id, title: t.title, artist: t.artist, album: t.album })),
    play: (id) => {
      playTrack(id);
      openNowPlaying();
    },
    toast: (message) => toast(message)
  };

  init();
})();
