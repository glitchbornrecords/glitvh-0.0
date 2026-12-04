export interface HeckleStep {
  id: 'move' | 'combat_mp' | 'boost_beat' | 'extract';
  title: string;
  body: string;
}

export const COLD_OPEN_HECKLES: HeckleStep[] = [
  {
    id: 'move',
    title: 'MOVE YOUR ASS, DUMMY',
    body: '"Thumb down to anchor the stick, drag to walk (or WASD). Seriously? You should already know how legs work."',
  },
  {
    id: 'combat_mp',
    title: 'YES, IT SHOOTS BY ITSELF',
    body: '"GlitchBolt fires automatically and spends MP. Run dry and magic halts—Physical slashes siphon MP back. Keep up, genius."',
  },
  {
    id: 'boost_beat',
    title: 'TRY HAVING A PULSE',
    body: '"Tap Boost (or Spacebar) when the Beat-Ring snaps for +25% juice. Assuming an empty husk like you can hear a downbeat."',
  },
  {
    id: 'extract',
    title: 'FINISH THE FEED KING',
    body: '"Drop the Proxy Hound and crush the Feed King. First Main Boss kill auto-extracts you cleanly—try not to embarrass us."',
  },
];

export interface LilbotDialogueBeat {
  id: string;
  speaker: string;
  channelTag: string;
  text: string;
  unlockBanner?: string;
}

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
    text: "Alright, dipshit, you're what we call in the biz a Dead Signal. Look at you—not a single word out of your mouth. Just an empty husk, nothing left inside. You're gonna keep replaying here over and over until you get this shit right. I'm Lilbot—your curator for however long that takes.",
  },
  {
    id: 'memory_tape_01',
    speaker: 'LILBOT',
    channelTag: 'CH-01 // MEMORY TAPE 01: FEED KING',
    text: "First off, we've got two memories open. Tape One: the Feed King. Remember back when you were a kid and that little cocksucker kept getting you over and over, running what everybody else was hearing? Well guess what—you get to replay that memory until you get it right.",
  },
  {
    id: 'memory_tape_02',
    speaker: 'LILBOT',
    channelTag: 'CH-02 // MEMORY TAPE 02: FATEFUL',
    text: "Now Tape Two... Tape Two's a real fucking doozy. This one's for the ones who came to the hospital and never left, with lives taken in the blink of an eye. Worlds start over and over. Try not to fuck this one up this time.",
  },
  {
    id: 'unlock_sanctuary_deck',
    speaker: 'LILBOT',
    channelTag: 'CH-00 // LAGER BOT & ACT I DECK',
    text: "Lager Bot's over by the anvil—he's the half of this mess that just shrugs, chugs a beer, and mutters 'Yeah, whatever, I'm just gonna smash things to death until they're cooler.' Beat Difficulty 1 & 2 on Feed King and Fateful to crack Tape 03, then Tape 04. Now get back in the static.",
    unlockBanner: 'UNLOCKED: SANCTUARY TAPE DECK & HIDDEN GLITCH-ECHOES',
  },
];

export interface GlitchEchoFragment {
  id: string;
  code: string;
  title: string;
  tapeSource: string;
  unlockHint: string;
  transcript: string;
  requiredTrackId: string;
  requiredRiskTier: number;
}

export const GLITCH_ECHO_FRAGMENTS: GlitchEchoFragment[] = [
  {
    id: 'echo_01_empty_chair',
    code: 'ECHO-01 // CH-01 BLEED',
    title: 'Talking To Static',
    tapeSource: 'Tape 01 · Feed King',
    unlockHint: 'Defeat Feed King Main Boss (Difficulty 1)',
    transcript:
      '[COURTYARD MIC] "...why is the stray staring at an empty stone ledge? There is nobody standing there. Just a silent husk clutching broken glass and nodding at thin air."',
    requiredTrackId: 'track_01_feed_king',
    requiredRiskTier: 1,
  },
  {
    id: 'echo_02_fracture_line',
    code: 'ECHO-02 // CH-01 DEEP',
    title: 'Nothing Left Inside',
    tapeSource: 'Tape 01 · Feed King',
    unlockHint: 'Clear Feed King on Difficulty 2',
    transcript:
      '[SIGNAL LOG] Mind, body, and frequency sheared apart. The body stayed mute; the venom tore loose and walked off on two tiny steel legs. Nobody on the feed noticed.',
    requiredTrackId: 'track_01_feed_king',
    requiredRiskTier: 2,
  },
  {
    id: 'echo_03_code_blue_rupture',
    code: 'ECHO-03 // CH-02 BLEED',
    title: '03:14 AM — Flatline Rupture',
    tapeSource: 'Tape 02 · Fateful',
    unlockHint: 'Defeat Fateful Main Boss (Difficulty 1)',
    transcript:
      '[ER MONITOR] Pulse zero for forty-one seconds. When the paddles fired, the lights fractured into violet static. Something small, loud, and awake stepped out—and the nurses walked straight through him.',
    requiredTrackId: 'track_02_fateful',
    requiredRiskTier: 1,
  },
  {
    id: 'echo_04_lager_side',
    code: 'ECHO-04 // CH-02 DEEP',
    title: 'The Other Half of the Crack',
    tapeSource: 'Tape 02 · Fateful',
    unlockHint: 'Clear Fateful on Difficulty 2',
    transcript:
      '[ANVIL MIC] One half of the rupture stayed sharp and cruel. The other half cracked a warm lager: "Yeah, whatever—I\'m just gonna smash things to death until they\'re cooler."',
    requiredTrackId: 'track_02_fateful',
    requiredRiskTier: 2,
  },
  {
    id: 'echo_05_thin_walls',
    code: 'ECHO-05 // CH-03 BLEED',
    title: 'Wallpaper Over Hospital Tile',
    tapeSource: 'Tape 03 · Cursery Rhymez',
    unlockHint: 'Defeat Cursery Rhymez Main Boss (Difficulty 1)',
    transcript:
      '[NURSERY TAPE] Peel back the dollhouse wallpaper and wet ER linoleum gleams underneath. The worlds are dragging together, yet none of them can see the blue bot heckling from the rafters.',
    requiredTrackId: 'track_03_cursery_rhymez',
    requiredRiskTier: 1,
  },
  {
    id: 'echo_06_act1_resonance',
    code: 'ECHO-06 // CH-04 BLEED',
    title: 'Before The Three Acts Collide',
    tapeSource: 'Tape 04 · Steel and Flesh',
    unlockHint: 'Defeat Steel and Flesh Main Boss (Difficulty 1)',
    transcript:
      '[CARRIER WAVE] Even the Suited Silverback and Da Brig only lock eyes on the silent husk—never Lilbot beside you. Not until the end of Act III forces every world to see what you willed into existence.',
    requiredTrackId: 'track_04_steel_and_flesh',
    requiredRiskTier: 1,
  },
];

export type TacticalAbilityId =
  | 'executioners_mark'
  | 'void_echo_pulse'
  | 'sanguine_harvest'
  | 'overclock_reflex';

export interface TacticalAbilityDef {
  id: TacticalAbilityId;
  title: string;
  accent: string;
  effectLabel: string;
  description: string;
  unlockHint: string;
}

export const TACTICAL_ABILITIES: TacticalAbilityDef[] = [
  {
    id: 'executioners_mark',
    title: "Executioner's Mark",
    accent: '#F43F5E',
    effectLabel: '+28% Boss & Elite DMG',
    description: 'Locks CRT target crosshairs onto Proxy Hounds and Track Bosses for lethal crit windows.',
    unlockHint: 'Cleared on Tape 01 Difficulty 1',
  },
  {
    id: 'void_echo_pulse',
    title: 'Void Echo Pulse',
    accent: '#22E5FF',
    effectLabel: 'Boost Releases 6m Shockwave',
    description: 'Triggering Spacebar Boost discharges an inked shockwave that shoves back swarms.',
    unlockHint: 'Cleared with 1+ Risk Seal',
  },
  {
    id: 'sanguine_harvest',
    title: 'Sanguine Harvest',
    accent: '#A855F7',
    effectLabel: '+4 MP & +2 HP on Kill',
    description: 'Shattered foes bleed residual carrier charge directly into your MP & HP bars.',
    unlockHint: 'Cleared on Difficulty 2+',
  },
  {
    id: 'overclock_reflex',
    title: 'Overclock Reflex',
    accent: '#FBBF24',
    effectLabel: '-15% All Cooldowns',
    description: 'Pushes VCR tape-deck cadence to SP+ speed across both Magic and Siphon skills.',
    unlockHint: 'Forged 1+ Mythic Relic',
  },
];

export interface VhsTapeManifest {
  trackId: string;
  tapeCode: string;
  broadcastMood: string;
  trackerNote: string;
}

export const VHS_TAPE_MANIFESTS: Record<string, VhsTapeManifest> = {
  track_01_feed_king: {
    trackId: 'track_01_feed_king',
    tapeCode: 'SP // CH-01 · 140 BPM',
    broadcastMood: 'Sunken Ossuary & Black-Water Causeway · Grim Ink-Comic Broadcast',
    trackerNote: 'Tape 01 holds the earliest Feed King memory loop—twin stone arch bridges over black-water static.',
  },
  track_02_fateful: {
    trackId: 'track_02_fateful',
    tapeCode: 'SP // CH-02 · 108 BPM',
    broadcastMood: 'Stormy Midnight Trauma Ward · Haunted Clinical Signal',
    trackerNote: 'Tape 02 replays the 03:14 AM flatline rupture where Lilbot and Lager Bot split from the husk.',
  },
  track_03_cursery_rhymez: {
    trackId: 'track_03_cursery_rhymez',
    tapeCode: 'LP // CH-03 · 132 BPM',
    broadcastMood: 'Possessed Dollhouse & Nursery · Warped Lullaby Static',
    trackerNote: 'Wallpaper peeling over hospital tile—the nursery clockwork bleeds into Act I.',
  },
  track_04_steel_and_flesh: {
    trackId: 'track_04_steel_and_flesh',
    tapeCode: 'EP // CH-04 · 136 BPM',
    broadcastMood: 'Cyber-Forge & Broadcast Voice Spire · Dragon-Core Surge',
    trackerNote: 'Act I finale frequency where every world starts colliding on the same carrier wave.',
  },
};

export interface GlitchNpcDialogue {
  speakerId: 'lager_bot' | 'blue_bot' | 'lexicon_keeper';
  speakerName: string;
  channel: string;
  line: string;
}

export const GLITCH_NPC_DIALOGUES: GlitchNpcDialogue[] = [
  {
    speakerId: 'blue_bot',
    speakerName: 'LILBOT',
    channel: 'CH-01 // TAPE DECK',
    line: 'Pick ONE starter glyph, stack as many Risk Seals as your spine can handle, and quit stalling at the menu.',
  },
  {
    speakerId: 'lager_bot',
    speakerName: 'LAGER BOT',
    channel: 'CH-06 // FORGE HEARTH',
    line: 'Shards in, Mythic iron out. You bring the static, I bring the hammer and a lukewarm six-pack.',
  },
  {
    speakerId: 'lexicon_keeper',
    speakerName: 'ARCHIVE VOICE',
    channel: 'CH-05 // LEXICON',
    line: 'Every tape cleared peels another layer off the Dead Signal. Read the echoes if you want to remember why you split.',
  },
];
