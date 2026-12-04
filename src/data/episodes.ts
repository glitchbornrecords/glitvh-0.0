export interface VhsBroadcastProfile {
  tapeCode: string;
  channelLabel: string;
  cassetteAccent: string;
  tintOverlay: string;
  scanlineAlpha: number;
  rgbSplitPrimary: string;
  rgbSplitSecondary: string;
  trackingBurstColor: string;
  genreFlavor: string;
}

export interface EpisodeTapeManifest {
  episodeIndex: number;
  trackId: string;
  tapeCode: string;
  channelLabel: string;
  title: string;
  subtitle: string;
  genreTag: string;
  vhsProfile: VhsBroadcastProfile;
  fivePlateSpec: {
    surfaces: string;
    landmarks: string;
    propsDecals: string;
    enemies: string;
    bosses: string;
  };
  storyBeats: string[];
  unlockHighlights: string[];
  questHookIds: string[];
  seasonEligible: boolean;
}

export const EPISODE_TAPES: EpisodeTapeManifest[] = [
  {
    episodeIndex: 1,
    trackId: 'track_01_feed_king',
    tapeCode: 'TAPE 01',
    channelLabel: 'CH-01',
    title: 'Feed King',
    subtitle: 'Chasm Clifftop Courtyard · 140 BPM · Grim Ink-Comic Broadcast',
    genreTag: 'Tech-Occult Satire',
    vhsProfile: {
      tapeCode: 'TAPE 01',
      channelLabel: 'CH-01',
      cassetteAccent: '#B347FF',
      tintOverlay: 'rgba(18, 12, 32, 0.24)',
      scanlineAlpha: 0.16,
      rgbSplitPrimary: '#B347FF',
      rgbSplitSecondary: '#22E5FF',
      trackingBurstColor: '#D946EF',
      genreFlavor: 'Grim Ink-Comic Chasm Obsidian + Glitch Violet / Cyan Static',
    },
    fivePlateSpec: {
      surfaces: 'Cracked obsidian flagstones, black-water causeway, twin stone choke-bridges',
      landmarks: 'Northern extraction stone archway, sunken ossuary pit, four lit ritual braziers',
      propsDecals: 'Mossy broken gothic planters, glowing sigil cracks, drifting ash embers',
      enemies: 'Doomscroll Drone, Bot-Farm Caster, Moderation Brute',
      bosses: 'Proxy Hound (Mini), Feed King (Main), Overclocked Sovereign (Encore)',
    },
    storyBeats: [
      'Signal lock on CH-01: cursed algorithmic feed leaks across the clifftop courtyard.',
      'Mid-song Proxy Hound breach tests the causeway bridges under violet VHS static.',
      'Climax coronation: dethrone the Feed King and extract through the northern stone archway.',
    ],
    unlockHighlights: [
      'Rift Tier progression & stacked Gothic Risk Contracts',
      'Reaper Shroud hero cosmetic milestone',
      'Track 01 Mastery ranks & Encore Overclocked Sovereign loop',
    ],
    questHookIds: ['bounty_feed_king_clear', 'mastery_track_01', 'ach_first_boss_extract'],
    seasonEligible: true,
  },
  {
    episodeIndex: 2,
    trackId: 'track_02_fateful',
    tapeCode: 'TAPE 02',
    channelLabel: 'CH-02',
    title: 'Fateful',
    subtitle: 'Stormy Midnight Trauma Ward · 108 BPM · Haunted Clinical Signal',
    genreTag: 'Solemn Haunted ER',
    vhsProfile: {
      tapeCode: 'TAPE 02',
      channelLabel: 'CH-02',
      cassetteAccent: '#FF8A2B',
      tintOverlay: 'rgba(11, 24, 34, 0.26)',
      scanlineAlpha: 0.18,
      rgbSplitPrimary: '#FF8A2B',
      rgbSplitSecondary: '#38BDF8',
      trackingBurstColor: '#F97316',
      genreFlavor: 'Stormy Midnight Ward Teal + Blood-Amber / Frost Cyan Static',
    },
    fivePlateSpec: {
      surfaces: 'Wet checkered hospital linoleum, storm-lit corridor tiles, fractured MRI floor',
      landmarks: 'Central Nurses Station island, MRI hazard crater, gothic double EXIT doors',
      propsDecals: 'Weathered rolling hospital gurneys, flickering emergency red sconces, rain streaks',
      enemies: 'Flatline Wisp, IV-Drip Phantom, Code-Blue Warden, Fluorescent Shade',
      bosses: 'Code Black (Mini), Waiting Room Reaper (Main), Shattered Heart (Encore)',
    },
    storyBeats: [
      'Midnight triage broadcast on CH-02 as lightning fractures the emergency ward.',
      'Code Black surge traps the ambulance bay beneath blood-amber tracking distortion.',
      'Chief Surgeon vigil: survive the Waiting Room Reaper and walk out the double EXIT doors.',
    ],
    unlockHighlights: [
      'Cursed CRT Drone Lilbot skin & Track 02 Mastery ladder',
      'High-Risk ICU Encore loop against Shattered Heart',
      'Clinical highbrow extraction & flatline verdict decks',
    ],
    questHookIds: ['bounty_fateful_clear', 'mastery_track_02', 'ach_reaper_discharge'],
    seasonEligible: true,
  },
  {
    episodeIndex: 3,
    trackId: 'track_03_cursery_rhymez',
    tapeCode: 'TAPE 03',
    channelLabel: 'CH-03',
    title: 'Cursery Rhymez',
    subtitle: 'Possessed Dollhouse & Nursery · 132 BPM · 3:25',
    genreTag: 'Possessed Dollhouse / Haunted Toys',
    vhsProfile: {
      tapeCode: 'TAPE 03',
      channelLabel: 'CH-03',
      cassetteAccent: '#A855F7',
      tintOverlay: 'rgba(22, 12, 30, 0.28)',
      scanlineAlpha: 0.20,
      rgbSplitPrimary: '#A855F7',
      rgbSplitSecondary: '#84CC16',
      trackingBurstColor: '#EF4444',
      genreFlavor: 'Moonlit Dollhouse Purple + Toxic Nursery Lime / Blood-Red Doll-Eye Static',
    },
    fivePlateSpec: {
      surfaces: 'Warped miniature dollhouse hardwood, cracked porcelain nursery tile, peeling floral wallpaper floors',
      landmarks: 'Oversized attic staircase landing, music-box crib island, glowing nursery toybox rift',
      propsDecals: 'Scattered wooden alphabet blocks, shattered porcelain doll heads, tangled marionette strings, crayon sigils',
      enemies: 'Porcelain Stalker, Wind-Up Razor Soldier, Jack-in-the-Box Mimic, Stitched Plush Horror',
      bosses: 'Clockwork Matron (Mini), The Porcelain Matriarch (Main), Grand Dollhouse Maw (Encore)',
    },
    storyBeats: [
      '"Gather \'round, time for a bedtime story — this ain\'t for your fucking kids." Music-box static unlocks the dollhouse attic.',
      'Possessed porcelain dolls, wind-up razor soldiers, and nursery-rhyme horrors swarm past Humpty\'s cracked wall and the cuckoo clock.',
      '"Ashes, ashes, we all fall down" — survive the Ring Around the Rosie sub-drop and escape through the glowing toybox rift.',
    ],
    unlockHighlights: [
      'Playable Tape 03 audio + cover art live in the Sanctuary Deck',
      'Cursed toybox relic pool & possessed porcelain boss deck',
      'Seasonal leaderboard & Track 03 Mastery ladder',
    ],
    questHookIds: ['bounty_cursery_rhymez_clear', 'mastery_track_03'],
    seasonEligible: true,
  },
  {
    episodeIndex: 4,
    trackId: 'track_04_steel_and_flesh',
    tapeCode: 'TAPE 04',
    channelLabel: 'CH-04',
    title: 'Steel and Flesh',
    subtitle: 'Cyber-Forge & Cosmic Broadcast Spire · 136 BPM · 4:02',
    genreTag: 'Cyber-Metal Collab · Becoming A Voice',
    vhsProfile: {
      tapeCode: 'TAPE 04',
      channelLabel: 'CH-04',
      cassetteAccent: '#22C55E',
      tintOverlay: 'rgba(8, 22, 14, 0.28)',
      scanlineAlpha: 0.20,
      rgbSplitPrimary: '#22C55E',
      rgbSplitSecondary: '#EF4444',
      trackingBurstColor: '#4ADE80',
      genreFlavor: 'Toxic Neon Emerald Lightning + Red-Eyed Crimson / Psychonaut Signal Static',
    },
    fivePlateSpec: {
      surfaces: 'Riveted steel-floor walkways, glowing circuit-grid deck plating, shattered containment-lab glass',
      landmarks: 'Broadcast Voice Spire core, broken primate containment cage, Da Brig\'s hovering psychonaut console',
      propsDecals: 'Snapped cybernetic wires & cut strings, molten dragon-claw scorch marks, cosmic third-eye glyphs',
      enemies: 'Cyber-Lab Monkey, Suit-Enforcer Ape, Psychonaut Saucer Scout, Glitch-Circuit Drone, Ember Hatchling',
      bosses: 'The Suited Silverback (Mini), Da Brig: Psychonaut Alien (Main), The Dragon Deep Within (Encore)',
    },
    storyBeats: [
      '"Woke in silence, wires in my skin — they gave me circuits, I gave \'em soul." Break out of the silent steel cages.',
      'The Gorilla in a Suit smashes the corporate grid while Da Brig warps the broadcast signal with cosmic psychonaut frequencies.',
      '"I\'m not steel, I\'m not skin — I\'m the dragon deep within!" Awaken your voice and ascend in flesh and tech.',
    ],
    unlockHighlights: [
      'Playable Tape 04 collab audio + cover art live in the Sanctuary Deck',
      'Gorilla-in-a-Suit & Da Brig guest boss encounters + Dragon Deep Within Encore',
      'Seasonal leaderboard & Track 04 Mastery ladder',
    ],
    questHookIds: ['bounty_steel_and_flesh_clear', 'mastery_track_04'],
    seasonEligible: true,
  },
];

export function getEpisodeByTrackId(trackId: string): EpisodeTapeManifest {
  return (
    EPISODE_TAPES.find((ep) => ep.trackId === trackId) ?? EPISODE_TAPES[0]
  );
}

export function getVhsProfileForTrack(trackId: string): VhsBroadcastProfile {
  return getEpisodeByTrackId(trackId).vhsProfile;
}
