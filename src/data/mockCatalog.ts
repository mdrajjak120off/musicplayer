import type {ChannelLists, GenreChip, GenreKey, HomeFeedData, Track} from '../types/music';

export const DEFAULT_CHANNEL_LISTS: ChannelLists = {
  newSongs: [
    'UCq-Fj5jknLsUf-MWSy4_brA', // T-Series
    '@CokeStudioBangla',        // Coke Studio Bangla
    'UCe4LM_eKc9ywRmVuBm5pjQg', // Atlantic Records
    'UCFFbwnve3yF62-tVXkTyHqg', // Zee Music Company
  ],
  bangla: [
    '@CokeStudioBangla', // Coke Studio Bangla
    '@GSeriesMusic',     // G Series Music
    '@SangeetaMusicBD',  // Sangeeta Music
    '@CMVMusic',         // CMV Music
  ],
  hindi: [
    'UCq-Fj5jknLsUf-MWSy4_brA', // T-Series
    'UCFFbwnve3yF62-tVXkTyHqg', // Zee Music Company
    'UCbTLwN10NoCU4WDzLf1JMOA', // YRF
    '@SonyMusicIndia',          // Sony Music India
  ],
  english: [
    'UCe4LM_eKc9ywRmVuBm5pjQg', // Atlantic Records
    'UC-J-KZfRV8c13fOCkhXdLiQ', // Warner Records
    '@VEVO',                    // VEVO
  ],
};

export const GENRE_CHIPS: GenreChip[] = [
  {key: 'trending', label: 'Trending', query: 'trending music official audio'},
  {key: 'bangla', label: 'Bangla Songs', query: 'bangla new song official audio lyric video'},
  {key: 'hindi', label: 'Hindi', query: 'hindi new song official audio lyric video'},
  {key: 'english', label: 'English', query: 'english pop hits official audio'},
  {key: 'lofi', label: 'Lo-Fi', query: 'lofi hip hop beats chill study official audio'},
  {key: 'pop', label: 'Pop', query: 'pop hits official audio lyric video'},
  {key: 'acoustic', label: 'Acoustic', query: 'acoustic session live unplugged song'},
  {key: 'edm', label: 'EDM', query: 'electronic dance music official audio festival'},
];

export const REGION_OPTIONS = [
  {code: 'BD', label: 'Bangladesh'},
  {code: 'IN', label: 'India'},
  {code: 'US', label: 'United States'},
  {code: 'GB', label: 'United Kingdom'},
  {code: 'JP', label: 'Japan'},
  {code: 'DE', label: 'Germany'},
  {code: 'BR', label: 'Brazil'},
];

export const MOCK_MUSIC_CATALOG: Track[] = [
  {
    id: 'demo-bangla-river',
    title: 'Nodir Oparer Shondha (Official Audio)',
    artist: 'Arifur Rahman & Meghbalok',
    channelTitle: 'Padma Folk Studio',
    durationSeconds: 268,
    durationLabel: '4:28',
    thumbnail: '/src/assets/images/cover_bangla_river_1798296215400.jpg',
    viewsLabel: '6.4M plays',
    publishedLabel: '5 days ago',
    genre: 'bangla',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-lofi-rain',
    title: 'Shibuya Rain Tape (Side A)',
    artist: 'Kaito & Haru',
    channelTitle: 'TapeRoom Sessions',
    durationSeconds: 214,
    durationLabel: '3:34',
    thumbnail: '/src/assets/images/cover_lofi_rain_1798296214576.jpg',
    viewsLabel: '4.2M plays',
    publishedLabel: '2 weeks ago',
    genre: 'lofi',
    source: 'demo',
    isVideo: false,
  },
  {
    id: 'demo-midnight-pop',
    title: 'Afterhours in Vermilion (Official Audio)',
    artist: 'Nadia Voss',
    channelTitle: 'Nadia Voss Music',
    durationSeconds: 198,
    durationLabel: '3:18',
    thumbnail: '/src/assets/images/cover_midnight_pop_1798296216109.jpg',
    viewsLabel: '12.8M plays',
    publishedLabel: '3 days ago',
    genre: 'english',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-edm-horizon',
    title: 'Solar Flare Arena Edit (Official Video)',
    artist: 'Korsakov & Maren',
    channelTitle: 'Horizon Records',
    durationSeconds: 229,
    durationLabel: '3:49',
    thumbnail: '/src/assets/images/cover_edm_horizon_1798296215490.jpg',
    viewsLabel: '8.6M plays',
    publishedLabel: '1 week ago',
    genre: 'english',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-acoustic-session',
    title: 'Cedar Window (Live Unplugged)',
    artist: 'Owen Mercer',
    channelTitle: 'Timberline Acoustic',
    durationSeconds: 245,
    durationLabel: '4:05',
    thumbnail: '/src/assets/images/cover_acoustic_session_1798296216019.jpg',
    viewsLabel: '2.9M plays',
    publishedLabel: '1 week ago',
    genre: 'acoustic',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-synth-drive',
    title: 'Coastline Sodium Lights (Lyric Video)',
    artist: 'Slow Meridian',
    channelTitle: 'Meridian Sounds',
    durationSeconds: 237,
    durationLabel: '3:57',
    thumbnail: '/src/assets/images/cover_synth_drive_1798296217301.jpg',
    viewsLabel: '5.1M plays',
    publishedLabel: '4 days ago',
    genre: 'english',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-bangla-monsoon',
    title: 'Brishti Bheja Shohore (Acoustic Session)',
    artist: 'Tasnia Kabir',
    channelTitle: 'Dhaka Room Live',
    durationSeconds: 252,
    durationLabel: '4:12',
    thumbnail: null,
    proceduralCover: {
      from: '#111C24',
      via: '#182A36',
      to: '#0E1217',
      accent: '#FF8A5B',
      motif: 'waves',
    },
    viewsLabel: '3.7M plays',
    publishedLabel: '6 days ago',
    genre: 'bangla',
    source: 'demo',
    isVideo: false,
  },
  {
    id: 'demo-bangla-chaya',
    title: 'Chayapother Gaan (Official Audio)',
    artist: 'Farhan & Shoroborno',
    channelTitle: 'Bengal Records',
    durationSeconds: 243,
    durationLabel: '4:03',
    thumbnail: null,
    proceduralCover: {
      from: '#141B19',
      via: '#1E2A26',
      to: '#0D1010',
      accent: '#FF7B54',
      motif: 'grid',
    },
    viewsLabel: '2.6M plays',
    publishedLabel: '2 weeks ago',
    genre: 'bangla',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-bangla-nilakash',
    title: 'Nil Akasher Niche (Folk Unplugged)',
    artist: 'Mahmudul Hasan',
    channelTitle: 'Padma Folk Studio',
    durationSeconds: 234,
    durationLabel: '3:54',
    thumbnail: null,
    proceduralCover: {
      from: '#19141C',
      via: '#261D2A',
      to: '#0D0C10',
      accent: '#FF6B4F',
      motif: 'arcs',
    },
    viewsLabel: '1.8M plays',
    publishedLabel: '3 weeks ago',
    genre: 'bangla',
    source: 'demo',
    isVideo: false,
  },
  {
    id: 'demo-hindi-raat',
    title: 'Raat Ki Baarish (Official Audio)',
    artist: 'Raghav Menon & Aisha',
    channelTitle: 'Bombay Tape Co.',
    durationSeconds: 249,
    durationLabel: '4:09',
    thumbnail: null,
    proceduralCover: {
      from: '#201315',
      via: '#311A1D',
      to: '#0E0C0D',
      accent: '#FF6B4F',
      motif: 'rings',
    },
    viewsLabel: '9.4M plays',
    publishedLabel: '2 days ago',
    genre: 'hindi',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-hindi-safar',
    title: 'Safar Mein Ho (Lyric Video)',
    artist: 'Kavya Sen',
    channelTitle: 'Studio Deccan',
    durationSeconds: 218,
    durationLabel: '3:38',
    thumbnail: null,
    proceduralCover: {
      from: '#1C1712',
      via: '#2E2318',
      to: '#0F0E0D',
      accent: '#F0B67F',
      motif: 'waves',
    },
    viewsLabel: '5.8M plays',
    publishedLabel: '1 week ago',
    genre: 'hindi',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-hindi-dhadkan',
    title: 'Shahar Ki Dhadkan (Studio Live)',
    artist: 'Zoya & The Brass',
    channelTitle: 'Mumbai Sessions',
    durationSeconds: 261,
    durationLabel: '4:21',
    thumbnail: null,
    proceduralCover: {
      from: '#17151C',
      via: '#261D22',
      to: '#0C0C0F',
      accent: '#FF5232',
      motif: 'bars',
    },
    viewsLabel: '4.1M plays',
    publishedLabel: '2 weeks ago',
    genre: 'hindi',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-hindi-chandni',
    title: 'Chandni Chowk Echoes (Acoustic)',
    artist: 'Devraj Rao',
    channelTitle: 'Indie Sangeet',
    durationSeconds: 205,
    durationLabel: '3:25',
    thumbnail: null,
    proceduralCover: {
      from: '#12191C',
      via: '#1E282D',
      to: '#0C0E10',
      accent: '#E8A87C',
      motif: 'vinyl',
    },
    viewsLabel: '2.3M plays',
    publishedLabel: '3 weeks ago',
    genre: 'hindi',
    source: 'demo',
    isVideo: false,
  },
  {
    id: 'demo-pop-mirage',
    title: 'Glass Elevator (Official Lyric Video)',
    artist: 'Jules Bennett',
    channelTitle: 'Westside Pop',
    durationSeconds: 204,
    durationLabel: '3:24',
    thumbnail: null,
    proceduralCover: {
      from: '#19141C',
      via: '#2A1D24',
      to: '#0D0C10',
      accent: '#FF6B4F',
      motif: 'rings',
    },
    viewsLabel: '7.3M plays',
    publishedLabel: '2 weeks ago',
    genre: 'english',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-lofi-coffee',
    title: 'Velvet Roast & Analog Dust',
    artist: 'Milo Park',
    channelTitle: 'Analog Shelf',
    durationSeconds: 186,
    durationLabel: '3:06',
    thumbnail: null,
    proceduralCover: {
      from: '#1E1714',
      via: '#2D201A',
      to: '#100E0E',
      accent: '#E8A87C',
      motif: 'vinyl',
    },
    viewsLabel: '1.9M plays',
    publishedLabel: '3 weeks ago',
    genre: 'lofi',
    source: 'demo',
    isVideo: false,
  },
  {
    id: 'demo-edm-pulse',
    title: 'Nightshift Subbass (Extended Mix)',
    artist: 'Dario & Soren',
    channelTitle: 'Kinetik Audio',
    durationSeconds: 274,
    durationLabel: '4:34',
    thumbnail: null,
    proceduralCover: {
      from: '#1A1113',
      via: '#2E1614',
      to: '#0D0C10',
      accent: '#FF5232',
      motif: 'bars',
    },
    viewsLabel: '4.8M plays',
    publishedLabel: '10 days ago',
    genre: 'edm',
    source: 'demo',
    isVideo: true,
  },
  {
    id: 'demo-acoustic-porch',
    title: 'Paper Lantern Waltz (Official Audio)',
    artist: 'Clara Lindholm',
    channelTitle: 'Nordic Porch',
    durationSeconds: 221,
    durationLabel: '3:41',
    thumbnail: null,
    proceduralCover: {
      from: '#1C1814',
      via: '#2B231A',
      to: '#0F0F12',
      accent: '#F0B67F',
      motif: 'arcs',
    },
    viewsLabel: '1.4M plays',
    publishedLabel: '1 month ago',
    genre: 'acoustic',
    source: 'demo',
    isVideo: false,
  },
];

export function buildMockHomeFeed(
  errorType?: HomeFeedData['errorType'],
  errorMessage?: string,
): HomeFeedData {
  const bangla = MOCK_MUSIC_CATALOG.filter((t) => t.genre === 'bangla');
  const hindi = MOCK_MUSIC_CATALOG.filter((t) => t.genre === 'hindi');
  const english = MOCK_MUSIC_CATALOG.filter((t) => t.genre === 'english');
  const trending = MOCK_MUSIC_CATALOG.slice(0, 9);
  const newSongs = [
    MOCK_MUSIC_CATALOG[9],
    MOCK_MUSIC_CATALOG[0],
    MOCK_MUSIC_CATALOG[2],
    MOCK_MUSIC_CATALOG[6],
    MOCK_MUSIC_CATALOG[10],
    MOCK_MUSIC_CATALOG[5],
  ].filter(Boolean);

  return {
    trending,
    trendingNextPageToken: null,
    newSongs,
    bangla,
    hindi,
    english,
    usedFallback: true,
    errorType,
    errorMessage,
  };
}

export function filterMockCatalog(genre: GenreKey, query?: string): Track[] {
  const q = (query ?? '').trim().toLowerCase();
  const list = genre === 'trending'
    ? [...MOCK_MUSIC_CATALOG]
    : MOCK_MUSIC_CATALOG.filter((t) => t.genre === genre);

  if (q) {
    const matched = MOCK_MUSIC_CATALOG.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.channelTitle.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q),
    );
    return matched.length > 0 ? matched : list;
  }

  return list;
}
