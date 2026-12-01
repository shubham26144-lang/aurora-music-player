/* ==========================================================================
   Aurora — voice assistant
   Click the mic in the search bar, Aurora asks which song to play, listens,
   then searches the library and plays the matching track. A wake-word mode
   keeps listening for “Hi Aurora” the same way.
   ========================================================================== */
(function () {
  'use strict';

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const WAKE_KEY = 'aurora:voice:wake';
  const $ = (sel) => document.querySelector(sel);

  let recognition = null;
  let wakeRec = null;
  let wakeEnabled = false;
  let asking = false;
  let hideTimer = null;
  let voices = [];

  const app = () => window.AuroraApp || { getTracks: () => [], play: () => {}, toast: () => {} };

  /* ------------------------------ speech out ----------------------------- */
  function loadVoices() {
    try { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (err) { voices = []; }
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function say(text, done) {
    let finished = false;
    let timer = null;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      if (done) done();
    };

    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
      finish();
      return;
    }
    try {
      speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 1.02;
      utterance.pitch = 1;
      const preferred = voices.find((v) => /en[-_]IN/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
      if (preferred) utterance.voice = preferred;
      utterance.onend = finish;
      utterance.onerror = finish;
      timer = setTimeout(finish, Math.min(9000, 2000 + text.length * 70));
      speechSynthesis.speak(utterance);
    } catch (err) {
      finish();
    }
  }

  /* -------------------------------- panel ------------------------------- */
  function openPanel(title, hint) {
    const panel = $('#voicePanel');
    if (!panel) return;
    clearTimeout(hideTimer);
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    $('#voiceStatus').textContent = title;
    $('#voiceHint').textContent = hint || '';
    $('#voiceTranscript').textContent = '';
    $('#voiceBtn').classList.add('is-listening');
  }

  function setPanel(title, hint, transcript, listening) {
    const panel = $('#voicePanel');
    if (!panel) return;
    $('#voiceStatus').textContent = title;
    if (hint !== undefined) $('#voiceHint').textContent = hint;
    if (transcript !== undefined) $('#voiceTranscript').textContent = transcript;
    panel.classList.toggle('is-listening', !!listening);
    $('#voiceBtn').classList.toggle('is-listening', !!listening);
  }

  function closePanel() {
    clearTimeout(hideTimer);
    const panel = $('#voicePanel');
    if (panel) {
      panel.classList.remove('is-open', 'is-listening');
      panel.setAttribute('aria-hidden', 'true');
    }
    $('#voiceBtn').classList.remove('is-listening');
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (err) { /* ignore */ }
    if (recognition) {
      const rec = recognition;
      recognition = null;
      try { rec.onend = null; rec.abort(); } catch (err) { /* ignore */ }
    }
    asking = false;
    resumeWake();
  }

  function fail(message) {
    setPanel('Voice', message, '', false);
    app().toast(message);
    hideTimer = setTimeout(closePanel, 3400);
  }

  /* ------------------------------- matching ----------------------------- */
  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanQuery(text) {
    return normalize(text)
      .replace(/\b(play|put on|start|bajao|suno|sunao|sunao na)\b/g, ' ')
      .replace(/\b(please|for me|on aurora|aurora|song|songs|track|music|the|a|an|me)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function similarity(query, text) {
    const q = normalize(query);
    const t = normalize(text);
    if (!q || !t) return 0;
    if (t === q) return 100;
    if (t.startsWith(q)) return 92;
    if (t.includes(q)) return 82;

    const qWords = q.split(' ').filter((word) => word.length > 1);
    if (!qWords.length) return 0;
    let hits = 0;
    qWords.forEach((word) => {
      if (t.split(' ').some((part) => part.startsWith(word) || word.startsWith(part))) hits += 1;
    });
    return (hits / qWords.length) * 74;
  }

  function findTrack(text) {
    const query = cleanQuery(text);
    if (!query) return null;
    let best = null;
    let bestScore = 0;
    app().getTracks().forEach((track) => {
      const score = Math.max(
        similarity(query, track.title),
        similarity(query, track.artist) * 0.85,
        similarity(query, track.album) * 0.6
      );
      if (score > bestScore) {
        bestScore = score;
        best = track;
      }
    });
    return bestScore >= 55 ? best : null;
  }

  /* ------------------------------- commands ----------------------------- */
  function handleCommand(text) {
    const heard = String(text || '').trim();
    if (!heard) {
      fail('I didn’t hear a song name. Tap the mic and try again.');
      return false;
    }

    const track = findTrack(heard);
    if (track) {
      app().play(track.id);
      setPanel('Playing', `${track.title} · ${track.artist}`, `“${heard}”`, false);
      app().toast(`Playing “${track.title}”`);
      say(`Playing ${track.title} by ${track.artist}.`, () => {
        hideTimer = setTimeout(closePanel, 1800);
      });
      return true;
    }

    const input = $('#searchInput');
    if (input) {
      input.value = heard;
      input.dispatchEvent(new Event('input'));
    }
    setPanel('No match', `I couldn’t find “${heard}”. Try another song, artist or album.`, '', false);
    say(`I couldn't find ${heard}. Try another song name.`, () => {
      hideTimer = setTimeout(closePanel, 2600);
    });
    return false;
  }

  /* ---------------------------- listening once -------------------------- */
  function askForSong() {
    if (!SR) {
      app().toast('Voice needs Chrome or Edge — this browser has no speech recognition.');
      return;
    }
    if (asking) return;
    asking = true;
    stopWake();
    openPanel('Hi, I’m Aurora', 'Which song would you like to play?');
    say('Which song would you like to play?', () => {
      if (asking) listenOnce();
    });
  }

  function listenOnce() {
    let rec;
    try {
      rec = new SR();
    } catch (err) {
      fail('Voice is unavailable in this browser.');
      return;
    }
    recognition = rec;
    rec.lang = 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalText = '';
    let settled = false;
    const settle = (fn) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      recognition = null;
      fn();
    };

    setPanel('Listening…', 'Say a song, artist or album name', '', true);
    const timer = setTimeout(() => { try { rec.stop(); } catch (err) { /* ignore */ } }, 9000);

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      const live = (finalText || interim).trim();
      if (live) $('#voiceTranscript').textContent = live;
      if (finalText) {
        settle(() => {
          try { rec.stop(); } catch (err) { /* ignore */ }
          handleCommand(finalText);
        });
      }
    };

    rec.onerror = (event) => {
      if (event.error === 'aborted') {
        settle(() => {});
        return;
      }
      settle(() => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          fail('Microphone access is blocked. Allow the mic for this page and try again.');
        } else if (event.error === 'no-speech') {
          fail('I didn’t hear anything. Tap the mic and try again.');
        } else if (event.error === 'network') {
          fail('Speech recognition needs an internet connection.');
        } else {
          fail(`Voice error: ${event.error}`);
        }
      });
    };

    rec.onend = () => {
      if (settled) return;
      settle(() => {
        if (finalText) handleCommand(finalText);
        else fail('I didn’t catch that. Tap the mic and try again.');
      });
    };

    try {
      rec.start();
    } catch (err) {
      settle(() => fail('Could not start listening.'));
    }
  }

  /* ------------------------------- wake word ---------------------------- */
  function setWakeButton() {
    const btn = $('#wakeBtn');
    if (!btn) return;
    btn.classList.toggle('is-on', wakeEnabled);
    btn.setAttribute('aria-pressed', String(wakeEnabled));
    btn.title = wakeEnabled ? 'Listening for “Hi Aurora” — click to stop' : 'Listen for “Hi Aurora”';
  }

  function enableWake(silent) {
    if (!SR) {
      app().toast('“Hi Aurora” needs Chrome or Edge.');
      return;
    }
    wakeEnabled = true;
    try { localStorage.setItem(WAKE_KEY, '1'); } catch (err) { /* ignore */ }
    setWakeButton();
    startWake();
    if (!silent) app().toast('Listening for “Hi Aurora”');
  }

  function disableWake() {
    wakeEnabled = false;
    try { localStorage.setItem(WAKE_KEY, '0'); } catch (err) { /* ignore */ }
    setWakeButton();
    stopWake();
    app().toast('“Hi Aurora” turned off');
  }

  function stopWake() {
    if (!wakeRec) return;
    const rec = wakeRec;
    wakeRec = null;
    try { rec.onend = null; rec.abort(); } catch (err) { /* ignore */ }
  }

  function resumeWake() {
    if (wakeEnabled && !wakeRec && !asking) setTimeout(startWake, 500);
  }

  function startWake() {
    if (!wakeEnabled || wakeRec || asking || document.hidden || !SR) return;
    let rec;
    try {
      rec = new SR();
    } catch (err) {
      return;
    }
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    wakeRec = rec;

    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const text = event.results[i][0].transcript.toLowerCase();
        if (/\b(hi|hey|hello|ok|okay)\s+aurora\b/.test(text) || /\baurora\b[\s,]*\b(play|suno|sunao)\b/.test(text)) {
          stopWake();
          app().toast('Yes? Which song should I play?');
          askForSong();
          return;
        }
      }
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        wakeEnabled = false;
        setWakeButton();
        try { localStorage.setItem(WAKE_KEY, '0'); } catch (err) { /* ignore */ }
        app().toast('Microphone permission is needed for “Hi Aurora”.');
      }
    };

    rec.onend = () => {
      if (wakeRec === rec) wakeRec = null;
      if (wakeEnabled && !asking && !document.hidden) setTimeout(startWake, 700);
    };

    try {
      rec.start();
    } catch (err) {
      wakeRec = null;
    }
  }

  /* -------------------------------- wiring ------------------------------ */
  function bind() {
    const micBtn = $('#voiceBtn');
    const wakeBtn = $('#wakeBtn');
    const cancelBtn = $('#voiceCancel');
    const panel = $('#voicePanel');

    if (micBtn) {
      micBtn.addEventListener('click', () => {
        if (asking) closePanel();
        else askForSong();
      });
    }
    if (wakeBtn) {
      wakeBtn.addEventListener('click', () => {
        if (wakeEnabled) disableWake();
        else enableWake();
      });
    }
    if (cancelBtn) cancelBtn.addEventListener('click', closePanel);
    if (panel) {
      panel.addEventListener('click', (event) => {
        if (event.target === panel) closePanel();
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && panel && panel.classList.contains('is-open')) {
        event.preventDefault();
        closePanel();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && wakeEnabled && !asking) startWake();
    });

    setWakeButton();
    let stored = '0';
    try { stored = localStorage.getItem(WAKE_KEY) || '0'; } catch (err) { /* ignore */ }
    if (stored === '1' && SR && navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'microphone' })
        .then((status) => {
          if (status.state === 'granted') enableWake(true);
        })
        .catch(() => { /* permission query unsupported */ });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  window.AuroraVoice = {
    askForSong,
    handleCommand,
    findTrack,
    enableWake,
    disableWake,
    get state() {
      return { supported: !!SR, wakeEnabled, asking };
    }
  };
})();
