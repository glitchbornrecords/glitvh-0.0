export interface TrackManifest {
  trackId: string;
  index: number;
  tapeCode: string;
  channel: string;
  title: string;
  subtitle: string;
  audioUrl: string;
  coverUrl: string;
  bpm: number;
  durationSec: number;
  accentHex: string;
  secondaryHex: string;
  climaxHex: string;
  unlockRequirement: string;
}

export const ACT_1_TRACKS: TrackManifest[] = [
  {
    trackId: 'track_01_feed_king',
    index: 0,
    tapeCode: 'TAPE 01',
    channel: 'CH-01',
    title: 'Feed King',
    subtitle: 'Chasm Clifftop Amphitheater · 140 BPM',
    audioUrl: '/assets/aistudio/feed_king__1__40152bca.mp3',
    coverUrl: '/assets/aistudio/Gemini_Generated_Image_n64o35n64o35n64o_ab2c1941.png',
    bpm: 140,
    durationSec: 98,
    accentHex: '#B347FF',
    secondaryHex: '#22E5FF',
    climaxHex: '#F43F5E',
    unlockRequirement: 'Unlocked (Cold-Open Training)',
  },
  {
    trackId: 'track_02_fateful',
    index: 1,
    tapeCode: 'TAPE 02',
    channel: 'CH-02',
    title: 'Fateful',
    subtitle: 'Stormy Midnight Trauma Ward · 108 BPM',
    audioUrl: '/assets/aistudio/fateful__1__c70f58a9.mp3',
    coverUrl: '/assets/aistudio/Gemini_Generated_Image_4ztcwu4ztcwu4ztc_e416d5ac.jpg',
    bpm: 108,
    durationSec: 212,
    accentHex: '#38BDF8',
    secondaryHex: '#FF8A2B',
    climaxHex: '#EF4444',
    unlockRequirement: 'Unlocked after Wake-Up',
  },
  {
    trackId: 'track_03_cursery_rhymez',
    index: 2,
    tapeCode: 'TAPE 03',
    channel: 'CH-03',
    title: 'Cursery Rhymez',
    subtitle: 'Possessed Dollhouse & Nursery · 132 BPM',
    audioUrl: '/assets/aistudio/cursery_rhymez.mp3',
    coverUrl: '/assets/aistudio/cursery_rhymez_cover.jpg',
    bpm: 132,
    durationSec: 205,
    accentHex: '#A855F7',
    secondaryHex: '#84CC16',
    climaxHex: '#EF4444',
    unlockRequirement: 'Clear Difficulty 1 & 2 on Feed King & Fateful',
  },
  {
    trackId: 'track_04_steel_and_flesh',
    index: 3,
    tapeCode: 'TAPE 04',
    channel: 'CH-04',
    title: 'Steel and Flesh',
    subtitle: 'Cyber-Forge & Broadcast Voice Spire · 136 BPM',
    audioUrl: '/assets/aistudio/steel_and_flesh.mp3',
    coverUrl: '/assets/aistudio/steel_and_flesh_cover.jpg',
    bpm: 136,
    durationSec: 242,
    accentHex: '#22C55E',
    secondaryHex: '#EF4444',
    climaxHex: '#F59E0B',
    unlockRequirement: 'Clear Difficulty 1 & 2 on Cursery Rhymez',
  },
];
