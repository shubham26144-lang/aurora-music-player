# Aurora — Premium Music Player

**Live app: https://shubham26144-lang.github.io/aurora-music-player/** — open it in Chrome or Edge and press play. The mic and “Hi Aurora” wake word need that HTTPS link (or localhost) and microphone permission.

A responsive, premium-looking music player built with **vanilla HTML, CSS and JavaScript** — no frameworks, no build step.

![status](https://img.shields.io/badge/status-live-8b5cf6) ![stack](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JS-f472b6)

## Features

- **Full playback control** — play, pause, next, previous, seek, volume/mute.
- **Queue modes** — shuffle and repeat (`off` / `all` / `one`).
- **Full-screen Now Playing page** — tap the song that is currently playing (list row, language card or the player artwork) and it opens with that song's artwork blurred across the background, big cover, tags, scrubber, transport controls, volume and an “Up next” queue. Close with the chevron or `Esc`.
- **Language sections** — Bollywood, Haryanvi, Bhojpuri and Punjabi rows, each with four songs, a heart on every cover and a “Play all” button.
- **28-track catalogue**, every song with its own audio file and its own cover artwork — the song you tap is always the song you hear.
- **Artwork everywhere** — covers in the list, cards, hero, player bar and a full-bleed blurred artwork background on the Now Playing page.
- **Dynamic song listing** — search by title, artist, album or genre; “Play all” and “Shuffle” actions.
- **Favorites category** — heart any track, persisted in `localStorage`, with its own view.
- **Recently played** — listening history ordered newest first.
- **Song tracking / stats** — per-track play counts shown in the list, total plays, time listened and your top track.
- **Voice control** — the mic inside the search bar asks “Which song would you like to play?”, listens, matches the song/artist/album you said and starts playing it. A **“Hi Aurora”** toggle keeps listening for the wake phrase at any time and runs the same flow.
- **Add your own songs** — import audio files; they are stored in IndexedDB so they survive reloads, and can be removed again.
- **Responsive design** — desktop sidebar, tablet and mobile layouts with bottom navigation, plus keyboard and OS media-key support.
- **Accessible touches** — focus states, ARIA labels, reduced-motion support.

## Run it

Any static server works:

```bash
# Python 3
python3 -m http.server 5500

# or Bun
bunx serve .
```

Then open <http://localhost:5500>.

> Opening `index.html` directly from disk mostly works, but IndexedDB/local file import behaves best when served over HTTP.

## Voice control

- **Mic in the search bar** — click it and Aurora speaks “Which song would you like to play?”, listens, then matches what you said against song titles, artists and albums and starts playing (opening the Now Playing page). If nothing matches, it says so and drops your phrase into the search box.
- **“Hi Aurora” wake word** — press the **Hi Aurora** pill in the top bar to keep listening. Say “Hi Aurora”, “Hey Aurora” or “OK Aurora” at any time and the same ask-and-play flow starts. Click the pill again to stop listening; the choice is remembered.
- Needs Chrome or Edge (Web Speech API), microphone permission and an internet connection for speech recognition. Replies use the browser's speech synthesis (an `en-IN` voice when available).

## Project structure

```
index.html            markup + inline SVG icon sprite (player bar, Now Playing page)
styles.css            design system, layout, language sections and responsive rules
data.js               the track catalogue + language categories
app.js                player engine, state, rendering, favorites, tracking, imports
voice.js              speech recognition, wake word, matching and spoken replies
assets/audio/*.mp3    28 unique song files (one per track)
assets/covers/*.jpg   28 song artworks used for covers + now-playing background
```

## Notes

- Audio ships with the app: each of the 28 tracks has its own normalized clip in `assets/audio/`, cut from the royalty-free [SoundHelix](https://www.soundhelix.com) catalogue. No two songs share the same file, and playback works offline.
- Song titles, artists and albums are original demo content; the artwork in `assets/covers/` was generated for each track.
- Imported local files are stored in IndexedDB and use a gradient cover with their initials, since they have no artwork.
- Favorites, play counts and listening time live in `localStorage`; imported audio files are stored in IndexedDB on your device only.
- Keyboard shortcuts: `Space` play/pause, `←/→` seek 5s, `↑/↓` volume, `M` mute, `N` next, `P` previous, `/` search.
