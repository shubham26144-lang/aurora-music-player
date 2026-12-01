/* Aurora — track catalogue.
 *
 * Every song has its own audio file in assets/audio/ (clips cut from the
 * royalty-free SoundHelix catalogue, normalized and encoded locally) so the
 * track you tap is always the track you hear.
 * Cover art lives in assets/covers/ — each song has its own image.
 */
window.CATEGORIES = [
  { id: 'bollywood', name: 'Bollywood songs', tagline: 'Filmy melodies, love songs & dance numbers' },
  { id: 'haryanvi', name: 'Haryanvi songs', tagline: 'Desi beats straight out of Haryana' },
  { id: 'bhojpuri', name: 'Bhojpuri songs', tagline: 'Folk rhythms, sohar and festive anthems' },
  { id: 'punjabi', name: 'Punjabi songs', tagline: 'Bhangra bangers and mellow pind vibes' }
];

window.CATALOG = [
  /* ------------------------------- global ------------------------------- */
  {
    id: 'track-1',
    title: 'Midnight Drive',
    artist: 'Nova Kade',
    album: 'Neon Hours',
    genre: 'Synthwave',
    year: 2026,
    c1: '#6d28d9',
    c2: '#f472b6',
    art: 'assets/covers/track-1.jpg',
    src: 'assets/audio/track-1.mp3'
  },
  {
    id: 'track-2',
    title: 'Velvet Static',
    artist: 'Liora Vahn',
    album: 'Soft Focus',
    genre: 'Dream Pop',
    year: 2025,
    c1: '#0ea5e9',
    c2: '#8b5cf6',
    art: 'assets/covers/track-2.jpg',
    src: 'assets/audio/track-2.mp3'
  },
  {
    id: 'track-3',
    title: 'Golden Hourglass',
    artist: 'The Paper Suns',
    album: 'Daylight Archive',
    genre: 'Indie',
    year: 2024,
    c1: '#f59e0b',
    c2: '#ef4444',
    art: 'assets/covers/track-3.jpg',
    src: 'assets/audio/track-3.mp3'
  },
  {
    id: 'track-4',
    title: 'Cobalt Rain',
    artist: 'Ash Mercer',
    album: 'Weather Systems',
    genre: 'Electronic',
    year: 2026,
    c1: '#2563eb',
    c2: '#22d3ee',
    art: 'assets/covers/track-4.jpg',
    src: 'assets/audio/track-4.mp3'
  },
  {
    id: 'track-5',
    title: 'Slow Collapse',
    artist: 'Mira Solace',
    album: 'Gravity Well',
    genre: 'Trip Hop',
    year: 2023,
    c1: '#4c1d95',
    c2: '#0f766e',
    art: 'assets/covers/track-5.jpg',
    src: 'assets/audio/track-5.mp3'
  },
  {
    id: 'track-6',
    title: 'Electric Bloom',
    artist: 'Static Garden',
    album: 'Bloom / Fade',
    genre: 'Future Bass',
    year: 2026,
    c1: '#d946ef',
    c2: '#f97316',
    art: 'assets/covers/track-6.jpg',
    src: 'assets/audio/track-6.mp3'
  },
  {
    id: 'track-7',
    title: 'Paper Planes at Dawn',
    artist: 'Kaito Ren',
    album: 'Skyline Letters',
    genre: 'Lo-fi',
    year: 2024,
    c1: '#38bdf8',
    c2: '#a78bfa',
    art: 'assets/covers/track-7.jpg',
    src: 'assets/audio/track-7.mp3'
  },
  {
    id: 'track-8',
    title: 'Glass Cathedral',
    artist: 'Odeon Choir',
    album: 'Reverb Rooms',
    genre: 'Ambient',
    year: 2022,
    c1: '#94a3b8',
    c2: '#6d28d9',
    art: 'assets/covers/track-8.jpg',
    src: 'assets/audio/track-8.mp3'
  },
  {
    id: 'track-9',
    title: 'Low Tide Lullaby',
    artist: 'Sera Nyx',
    album: 'Coastal Static',
    genre: 'Chillout',
    year: 2025,
    c1: '#0d9488',
    c2: '#60a5fa',
    art: 'assets/covers/track-9.jpg',
    src: 'assets/audio/track-9.mp3'
  },
  {
    id: 'track-10',
    title: 'Chrome Hearts',
    artist: 'Vela Quinn',
    album: 'Future Vintage',
    genre: 'Electro Pop',
    year: 2026,
    c1: '#be185d',
    c2: '#7c3aed',
    art: 'assets/covers/track-10.jpg',
    src: 'assets/audio/track-10.mp3'
  },
  {
    id: 'track-11',
    title: 'Nightswim',
    artist: 'Eldon Park',
    album: 'Aqua Noir',
    genre: 'Deep House',
    year: 2025,
    c1: '#1e3a8a',
    c2: '#2dd4bf',
    art: 'assets/covers/track-11.jpg',
    src: 'assets/audio/track-11.mp3'
  },
  {
    id: 'track-12',
    title: 'Aurora Bound',
    artist: 'Skyline Theory',
    album: 'Northern Lights',
    genre: 'Cinematic',
    year: 2026,
    c1: '#7c3aed',
    c2: '#22c55e',
    art: 'assets/covers/track-12.jpg',
    src: 'assets/audio/track-12.mp3'
  },

  /* ------------------------------ bollywood ----------------------------- */
  {
    id: 'bol-1',
    title: 'Tere Bina',
    artist: 'Aarav Mehta',
    album: 'Dil Ke Raaste',
    genre: 'Filmi',
    year: 2025,
    category: 'bollywood',
    c1: '#f43f5e',
    c2: '#f59e0b',
    art: 'assets/covers/bol-1.jpg',
    src: 'assets/audio/bol-1.mp3'
  },
  {
    id: 'bol-2',
    title: 'Saanson Ki Dhun',
    artist: 'Naina Verma',
    album: 'Rooh',
    genre: 'Romantic',
    year: 2024,
    category: 'bollywood',
    c1: '#a21caf',
    c2: '#f472b6',
    art: 'assets/covers/bol-2.jpg',
    src: 'assets/audio/bol-2.mp3'
  },
  {
    id: 'bol-3',
    title: 'Mumbai Nights',
    artist: 'Rohan Iyer',
    album: 'City of Dreams',
    genre: 'Dance',
    year: 2026,
    category: 'bollywood',
    c1: '#4c1d95',
    c2: '#f97316',
    art: 'assets/covers/bol-3.jpg',
    src: 'assets/audio/bol-3.mp3'
  },
  {
    id: 'bol-4',
    title: 'Ishq Ka Rang',
    artist: 'Simran Kapoor',
    album: 'Rangreza',
    genre: 'Filmi',
    year: 2023,
    category: 'bollywood',
    c1: '#be123c',
    c2: '#7c3aed',
    art: 'assets/covers/bol-4.jpg',
    src: 'assets/audio/bol-4.mp3'
  },

  /* ------------------------------- haryanvi ----------------------------- */
  {
    id: 'har-1',
    title: 'Chhori Haryanvi',
    artist: 'Deepak Ahlawat',
    album: 'Desi Tashan',
    genre: 'Desi Pop',
    year: 2025,
    category: 'haryanvi',
    c1: '#ea580c',
    c2: '#facc15',
    art: 'assets/covers/har-1.jpg',
    src: 'assets/audio/har-1.mp3'
  },
  {
    id: 'har-2',
    title: 'Jhajjar Road',
    artist: 'Ankit Boora',
    album: 'Roadways',
    genre: 'Folk Rap',
    year: 2024,
    category: 'haryanvi',
    c1: '#15803d',
    c2: '#facc15',
    art: 'assets/covers/har-2.jpg',
    src: 'assets/audio/har-2.mp3'
  },
  {
    id: 'har-3',
    title: 'Dil Mera Haryana',
    artist: 'Pooja Rathi',
    album: 'Mitti',
    genre: 'Desi Pop',
    year: 2026,
    category: 'haryanvi',
    c1: '#b91c1c',
    c2: '#f59e0b',
    art: 'assets/covers/har-3.jpg',
    src: 'assets/audio/har-3.mp3'
  },
  {
    id: 'har-4',
    title: 'Tau Ka Thumka',
    artist: 'Vikram Sirohi',
    album: 'Chaudhary Beats',
    genre: 'Dance',
    year: 2023,
    category: 'haryanvi',
    c1: '#7c2d12',
    c2: '#f59e0b',
    art: 'assets/covers/har-4.jpg',
    src: 'assets/audio/har-4.mp3'
  },

  /* ------------------------------- bhojpuri ----------------------------- */
  {
    id: 'bho-1',
    title: 'Bhojpuriya Raja',
    artist: 'Manish Yadav',
    album: 'Ganga Kinare',
    genre: 'Bhojpuri Pop',
    year: 2025,
    category: 'bhojpuri',
    c1: '#0d9488',
    c2: '#f59e0b',
    art: 'assets/covers/bho-1.jpg',
    src: 'assets/audio/bho-1.mp3'
  },
  {
    id: 'bho-2',
    title: 'Piya Tohra Bina',
    artist: 'Kavita Devi',
    album: 'Sohar',
    genre: 'Folk',
    year: 2024,
    category: 'bhojpuri',
    c1: '#db2777',
    c2: '#f59e0b',
    art: 'assets/covers/bho-2.jpg',
    src: 'assets/audio/bho-2.mp3'
  },
  {
    id: 'bho-3',
    title: 'Chhath Ghat',
    artist: 'Sunita Rai',
    album: 'Usha Arghya',
    genre: 'Devotional',
    year: 2026,
    category: 'bhojpuri',
    c1: '#ca8a04',
    c2: '#ea580c',
    art: 'assets/covers/bho-3.jpg',
    src: 'assets/audio/bho-3.mp3'
  },
  {
    id: 'bho-4',
    title: 'Holi Ke Rang',
    artist: 'Ravi Chauhan',
    album: 'Fagua',
    genre: 'Festive',
    year: 2023,
    category: 'bhojpuri',
    c1: '#c026d3',
    c2: '#facc15',
    art: 'assets/covers/bho-4.jpg',
    src: 'assets/audio/bho-4.mp3'
  },

  /* -------------------------------- punjabi ----------------------------- */
  {
    id: 'pun-1',
    title: 'Pind Diyan Galiyan',
    artist: 'Jass Dhillon',
    album: 'Pind',
    genre: 'Punjabi Folk',
    year: 2026,
    category: 'punjabi',
    c1: '#0ea5e9',
    c2: '#22c55e',
    art: 'assets/covers/pun-1.jpg',
    src: 'assets/audio/pun-1.mp3'
  },
  {
    id: 'pun-2',
    title: 'Bhangra Nights',
    artist: 'Guri Sandhu',
    album: 'Dhol Di Awaaz',
    genre: 'Bhangra',
    year: 2025,
    category: 'punjabi',
    c1: '#f59e0b',
    c2: '#dc2626',
    art: 'assets/covers/pun-2.jpg',
    src: 'assets/audio/pun-2.mp3'
  },
  {
    id: 'pun-3',
    title: 'Sohna Munda',
    artist: 'Simar Gill',
    album: 'Gabru',
    genre: 'Punjabi Pop',
    year: 2024,
    category: 'punjabi',
    c1: '#7c3aed',
    c2: '#22d3ee',
    art: 'assets/covers/pun-3.jpg',
    src: 'assets/audio/pun-3.mp3'
  },
  {
    id: 'pun-4',
    title: 'Tere Naal',
    artist: 'Nav Kaur',
    album: 'Ishq',
    genre: 'Romantic',
    year: 2026,
    category: 'punjabi',
    c1: '#be185d',
    c2: '#fb923c',
    art: 'assets/covers/pun-4.jpg',
    src: 'assets/audio/pun-4.mp3'
  }
];
