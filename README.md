# Aurora — Premium Music Player

A responsive, premium-looking music player built with **vanilla HTML, CSS and JavaScript** — no frameworks, no build step.

![status](https://img.shields.io/badge/status-live-8b5cf6) ![stack](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JS-f472b6)

## Features

- **Full playback control** — play, pause, next, previous, seek, volume/mute.
- **Queue modes** — shuffle and repeat (`off` / `all` / `one`).
- **Full-screen Now Playing page** — tap the song that is currently playing (list row, language card or the player artwork) and it opens with that song's artwork blurred across the background, big cover, tags, scrubber, transport controls, volume and an “Up next” queue. Close with the chevron or `Esc`.
- **Language sections** — Bollywood, Haryanvi, Bhojpuri and Punjabi rows, each with four songs, a heart on every cover and a “Play all” button.
- **28-track catalogue** ready to play, with generated gradient cover art.
- **Dynamic song listing** — search by title, artist, album or genre; “Play all” and “Shuffle” actions.
- **Favorites category** — heart any track, persisted in `localStorage`, with its own view.
- **Recently played** — listening history ordered newest first.
- **Song tracking / stats** — per-track play counts shown in the list, total plays, time listened and your top track.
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

## Project structure

```
index.html   markup + inline SVG icon sprite (player bar, Now Playing page)
styles.css   design system, layout, language sections and responsive rules
data.js      the track catalogue + language categories
app.js       player engine, state, rendering, favorites, tracking, imports
```

## Notes

- Demo audio is streamed from [SoundHelix](https://www.soundhelix.com) (royalty-free) and needs an internet connection. The regional songs are demo entries with original titles/artists; the free audio pool is shared across some of them.
- Cover art is generated from gradients, so the Now Playing background uses the song's own artwork colours.
- Favorites, play counts and listening time live in `localStorage`; imported audio files are stored in IndexedDB on your device only.
- Keyboard shortcuts: `Space` play/pause, `←/→` seek 5s, `↑/↓` volume, `M` mute, `N` next, `P` previous, `/` search.
