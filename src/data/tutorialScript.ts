/**
 * ============================================================================
 * GLITCHBORN — CANON TUTORIAL, LILBOT WAKE-UP & HIDDEN GLITCH-ECHOES SCRIPT
 * ============================================================================
 * 3-Act Season Canon (4 songs per Act = 12-song Season -> Open Season World):
 * - Protagonist: Nameless, silent empty husk (never speaks; Lilbot calls this out).
 * - Lilbot: Interdimensional rupture of the protagonist's own consciousness willed
 *   into existence. Nobody else can see or hear him until the end of Act III when
 *   all colliding worlds are finally brought into existence.
 * - Lager Bot: The numb, beer-drinking side of the rupture ("Yeah, whatever,
 *   I'm just gonna smash things to death until they're cooler.").
 * ============================================================================
 */

import { PlayerProfile, SanctuaryFeatureKey } from './types';
import { getUnlockedRiskTier } from './longevity';

export const ALL_SANCTUARY_FEATURES: SanctuaryFeatureKey[] = [
  'satchel',
  'constellation',
  'lexicon',
  'bounties',
  'forge',
  'portal',
];

/**
 * Returns whether a Sanctuary landmark/feature is unlocked for the given profile.
 * - During `'cold_open'`, returns `false` so ONLY the first Feed King training run is open on fresh boot.
 * - Once `'complete'` (or for legacy saves that already have kills, extractions, or level > 1), returns `true`.
 * - During `'lilbot_wakeup'`, returns `true` as Lilbot progressively unlocks each feature.
 */
export function isFeatureUnlocked(
  profile: PlayerProfile,
  feature: SanctuaryFeatureKey,
): boolean {
  if (profile.tutorialPhase === 'cold_open') {
    return false;
  }
  if (profile.tutorialPhase === 'complete') {
    return true;
  }
  if (
    profile.tutorialPhase === undefined &&
    (profile.totalKills > 0 || profile.totalExtractedRuns > 0 || profile.overallLevel > 1)
  ) {
    return true;
  }
  return (profile.unlockedSanctuaryFeatures ?? []).includes(feature);
}

export interface TrainingPromptStep {
  id: 'move' | 'combat_mp' | 'boost_beat' | 'extract';
  title: string;
  body: string;
}

/**
 * Condescending R-rated comic speech-bubble callouts shown during the zero-warning
 * Feed King cold-open slam-in (boot #1 skips Sanctuary straight into combat).
 */
export const TRAINING_FEED_KING_STEPS: TrainingPromptStep[] = [
  {
    id: 'move',
    title: 'MOVE YOUR ASS, DUMMY',
    body: '"Thumb down to anchor the stick, drag to walk. Seriously? You should already know how legs work—genuinely embarrassing that this needs a speech bubble."',
  },
  {
    id: 'combat_mp',
    title: 'YES, IT SHOOTS BY ITSELF',
    body: '"Attacks fire automatically, so stop mashing like a tourist. Magic burns MP and shuts off dry—Physical hits siphon it back. Keep up, genius."',
  },
  {
    id: 'boost_beat',
    title: 'TRY HAVING A PULSE',
    body: '"Tap the glowing Boost orb when the Beat-Ring snaps for +25% juice. Assuming an empty husk like you can even hear a fucking downbeat."',
  },
  {
    id: 'extract',
    title: 'IT’S CALLED A DOORWAY',
    body: '"Survive the Feed King or haul your sorry ass through the glowing northern Archway Rift when it opens. Try not to trip on the way out."',
  },
];

export interface LilbotDialogueBeat {
  id: string;
  speaker: string;
  channelTag: string;
  text: string;
  unlocks?: SanctuaryFeatureKey[];
  unlockBanner?: string;
}

/**
 * Post-training Sanctuary wake-up sequence with Lilbot (Act I Opening).
 * Edit text freely here; `unlocks` controls which Sanctuary features light up on each beat.
 */
export const LILBOT_WAKEUP_BEATS: LilbotDialogueBeat[] = [
  {
    id: 'wakeup_intro',
    speaker: 'LILBOT',
    channelTag: 'CH-00 // LILBOT WAKE-UP SIGNAL',
    text: "Oh, hey dipshit, you're finally awake.",
  },
  {
    id: 'dead_signal_husk',
    speaker: 'LILBOT',
    channelTag: 'CH-00 // DEAD SIGNAL INTAKE',
    text: "Alright, dipshit, you're what we call in the biz a Dead Signal. Look at you—not a single word out of your mouth. Just an empty husk, nothing left inside. You're gonna keep replaying here over and over and over until you get this shit right. First and foremost, I'm Lilbot—your curator for however the fuck long it takes you to get back into the swing of this dumb shit.",
  },
  {
    id: 'memory_tape_01',
    speaker: 'LILBOT',
    channelTag: 'CH-01 // MEMORY TAPE 01: FEED KING',
    text: "So first off, we've got two memories for you. Tape One: the Feed King. Remember back when you were a kid and that little cocksucker just kept getting you and getting you over and over, always in charge of what everybody else was hearing? Well guess what—you get to replay that memory forever until you get it right, motherfucker.",
  },
  {
    id: 'memory_tape_02',
    speaker: 'LILBOT',
    channelTag: 'CH-02 // MEMORY TAPE 02: FATEFUL',
    text: "Now Tape Two... Tape Two's a real fucking doozy. Remember that time? This one's for the ones who came to the hospital and never left, with lives taken in the blink of an eye. You watch these worlds start over and over and over. Try not to fuck this one up this time.",
  },
  {
    id: 'unlock_satchel_stars',
    speaker: 'LILBOT',
    channelTag: 'CH-00 // SATCHEL & STARS ONLINE',
    text: "Still mute? Figures. Fine—I've unsealed your Glitch-Grid Satchel and Constellation Stars. Pack relics together for Resonance (or tap Auto-Synergy if basic shapes hurt your skull) and spend Skill Points so your armor actually scales when you unlock Difficulty 2.",
    unlocks: ['satchel', 'constellation'],
    unlockBanner: 'UNLOCKED: GLITCH-GRID SATCHEL & CONSTELLATION STARS',
  },
  {
    id: 'unlock_lexicon_bounties',
    speaker: 'LILBOT',
    channelTag: 'CH-00 // ARCHIVE & HIDDEN STATIC',
    text: "I also unlocked the Bestiary Lexicon and Bounties, since silent husks apparently need gold stars to keep moving. Oh—and if you spot weird Glitch-Echo transcripts bleeding into the Lexicon? Don't overthink the static. Just collect your Shards and keep quiet.",
    unlocks: ['lexicon', 'bounties'],
    unlockBanner: 'UNLOCKED: LEXICON, BOUNTIES & GLITCH-ECHOES',
  },
  {
    id: 'unlock_forge_portal',
    speaker: 'LILBOT',
    channelTag: 'CH-00 // LAGER BOT & ACT I DECK',
    text: "Last up: Lager Bot's Forge—he's the half of this mess that just shrugs, chugs a beer, and smashes your junk to death until it's cooler—and the Act I Tape Deck. Beat Difficulty 1 & 2 on Feed King and Fateful to crack Tape 03, then Tape 04. Now get the hell back in the static.",
    unlocks: ['forge', 'portal'],
    unlockBanner: 'UNLOCKED: LAGER BOT FORGE & ACT I TAPE DECK',
  },
];

export interface GlitchEchoFragment {
  id: string;
  code: string;
  act: 1 | 2 | 3;
  title: string;
  tapeSource: string;
  unlockHint: string;
  transcript: string;
  checkUnlocked: (profile: PlayerProfile) => boolean;
}

/**
 * Secret VHS Glitch-Echo lore fragments hidden in the Lexicon Archive.
 * Slowly reveal the truth behind the empty husk, the rupture that willed Lilbot &
 * Lager Bot into existence, why nobody else can see Lilbot, and the colliding worlds.
 */
export const GLITCH_ECHO_FRAGMENTS: GlitchEchoFragment[] = [
  {
    id: 'echo_01_empty_chair',
    code: 'ECHO-01 // CH-01 BLEED',
    act: 1,
    title: 'Talking To Static',
    tapeSource: 'Tape 01 · Feed King',
    unlockHint: 'Defeat the Feed King Main Boss (Difficulty 1)',
    transcript:
      '[RECOVERED AUDIO — COURTYARD MIC] "...why is the stray staring at an empty stone ledge? There is nobody standing there. Just a silent husk clutching broken glass and nodding at thin air." — [TAPE SNAP]',
    checkUnlocked: (p) => getUnlockedRiskTier(p, 'track_01_feed_king') >= 1,
  },
  {
    id: 'echo_02_fracture_line',
    code: 'ECHO-02 // CH-01 DEEP',
    act: 1,
    title: 'Nothing Left Inside',
    tapeSource: 'Tape 01 · Feed King',
    unlockHint: 'Clear Feed King on Difficulty 2',
    transcript:
      '[SIGNAL LOG] Mind, body, and frequency did not die together—they sheared apart. The body stayed mute; the mouthful of venom tore loose and walked off on two tiny steel legs. Nobody on the feed noticed the split.',
    checkUnlocked: (p) => getUnlockedRiskTier(p, 'track_01_feed_king') >= 2,
  },
  {
    id: 'echo_03_code_blue_rupture',
    code: 'ECHO-03 // CH-02 BLEED',
    act: 1,
    title: '03:14 AM — Flatline Rupture',
    tapeSource: 'Tape 02 · Fateful',
    unlockHint: 'Defeat the Waiting Room Reaper (Difficulty 1)',
    transcript:
      '[ER MONITOR TRANSCRIPT] Pulse dropped to zero for forty-one seconds. When the defibrillator fired, the hallway lights fractured into violet static. Something small, loud, and bitterly awake stepped out of the spark—and the nurses walked right through him.',
    checkUnlocked: (p) => getUnlockedRiskTier(p, 'track_02_fateful') >= 1,
  },
  {
    id: 'echo_04_lager_side',
    code: 'ECHO-04 // CH-02 DEEP',
    act: 1,
    title: 'The Other Half of the Crack',
    tapeSource: 'Tape 02 · Fateful',
    unlockHint: 'Clear Fateful on Difficulty 2',
    transcript:
      '[ANVIL MIC — SANCTUARY] One half of the rupture stayed sharp and cruel to keep you moving. The other half grabbed a warm lager, picked up a hammer, and muttered: "Yeah, whatever—I\'m just gonna smash things to death until they\'re cooler."',
    checkUnlocked: (p) => getUnlockedRiskTier(p, 'track_02_fateful') >= 2,
  },
  {
    id: 'echo_05_thin_walls',
    code: 'ECHO-05 // CH-03 BLEED',
    act: 1,
    title: 'Wallpaper Over Hospital Tile',
    tapeSource: 'Tape 03 · Cursery Rhymez',
    unlockHint: 'Defeat the Cursery Rhymez Main Boss (Difficulty 1)',
    transcript:
      '[NURSERY TAPE OVERLAP] Peel back the dollhouse wallpaper and there is wet emergency-room linoleum underneath. The worlds are dragging into each other—porcelain dolls stepping over shattered MRI glass—yet none of them can see the blue bot heckling from the rafters.',
    checkUnlocked: (p) => getUnlockedRiskTier(p, 'track_03_cursery_rhymez') >= 1,
  },
  {
    id: 'echo_06_act1_resonance',
    code: 'ECHO-06 // CH-04 BLEED',
    act: 1,
    title: 'Before The Three Acts Collide',
    tapeSource: 'Tape 04 · Steel and Flesh',
    unlockHint: 'Defeat the Steel and Flesh Main Boss (Difficulty 1)',
    transcript:
      '[CARRIER WAVE — ACT I FINALE] Even the Suited Silverback and Da Brig only lock eyes on the silent husk—never the curator beside you. Not yet. Eight more tapes across Acts II and III before the borders collapse and every world is forced to see what you willed into existence.',
    checkUnlocked: (p) => getUnlockedRiskTier(p, 'track_04_steel_and_flesh') >= 1,
  },
];

export function countUnlockedGlitchEchoes(profile: PlayerProfile): number {
  return GLITCH_ECHO_FRAGMENTS.filter((e) => e.checkUnlocked(profile)).length;
}
