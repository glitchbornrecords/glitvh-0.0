export interface ReleaseNoteEntry {
  version: string;
  date: string;
  title: string;
  status: 'Current Build' | 'Previous Build';
  highlights: string[];
}

export const CURRENT_BUILD = {
  version: '0.11.0',
  channel: 'Playtest',
  statusText: 'Up to date',
  headline: 'Launch Infrastructure, Storefront, Cross-Tape Quests & Season 01 (Open Playtest)',
};

export const RELEASE_NOTES: ReleaseNoteEntry[] = [
  {
    version: '0.11.0',
    date: 'Dec 2026',
    title: 'Launch Infrastructure, Storefront, Cross-Tape Quests & Season 01 (Open Playtest)',
    status: 'Current Build',
    highlights: [
      'Added the Master Playtest vs. Production feature switch (RELEASE_FLAGS) keeping all features open during playtest while wiring clean production paywall, rewarded-ad, cloud-save, and DSP link toggles.',
      'Introduced the Fair F2P Storefront catalog (Supporter Broadcast Pass + 3 cosmetic skin packs with zero pay-to-win stats) and daily-capped Rewarded Ad placement definitions.',
      'Launched 4 Connected Cross-Tape Quests spanning CH-01 Feed King and CH-02 Fateful (Signal Cross-Bleed, Causeway to Trauma Ward, The Diaper Manifesto, Encore Frequency) with SP, Shard, and Skin rewards.',
      'Added Season 01: Dead Air fresh-character competition rules, seasonal score milestones, deterministic run scoring, and per-track official DSP/YouTube Music link slots.',
    ],
  },
  {
    version: '0.10.0',
    date: 'Dec 2026',
    title: 'Cursed VHS Broadcast, 36-Chunk Arenas & Stationary Tap-Anchor Controls',
    status: 'Previous Build',
    highlights: [
      'Added the Feed King Training Broadcast cold-open and Lilbot Wake-Up progressive Sanctuary unlock tutorial ("Oh, hey dipshit, you\'re finally awake.") with live movement, MP economy, On-Beat Boost, and extraction guidance.',
      'Introduced the Cursed VHS Broadcast presentation layer with per-tape chromatic profiles (TAPE 01 // CH-01 Feed King, TAPE 02 // CH-02 Fateful, plus encrypted TAPE 03 // CH-03 teaser), live beat-synced Boost Beat-Ring pulse, tracking burst telemetry, and configurable Full / Reduced / Off VHS FX modes.',
      'Upgraded arenas to modular 36-chunk streaming layouts and added the plug-and-play Episode Tape Manifest (5-plate pipeline spec) for dropping future genres directly into the VHS broadcast rack.',
      'Added Stationary Tap-Anchor (Fixed) and Dynamic thumbstick steering modes in Settings for crisp, drift-free mobile and touch navigation.',
      'Launched the Hero & Lilbot Cosmetic Skin Registry with playtest-unlocked irreverent skins (Diaper Menace, Tropical Castaway, Chaos Experiment) alongside Canon and unlockable variants.',
    ],
  },
  {
    version: '0.9.8',
    date: 'Dec 2026',
    title: 'Creative Baked-In Arenas, 6 Boss Decks, Strict MP & Brand Overhaul',
    status: 'Previous Build',
    highlights: [
      'Rebuilt both static painted arenas with baked-in architectural obstacles & continuous kiting loops: Feed King (Sunken Ossuary & Black-Water Causeway with two choke-bridges) and Fateful (Fractured Midnight Trauma Ward with central Nurses Station, MRI hazard crater, open SW breach loop, playable east stretcher choke, and rebuilt gothic EXIT double doors), paired with closer hero-centered camera zoom and tangent-slide obstacle steering.',
      'Implemented strict Magic MP economy (pause-when-dry per spell, Phantom Orbit recast floor & sustained regen drain, tightened Mana Orb drops), fixed Ember Hex delayed explosion overlap, unblocked all 42 Active Boost synergy cards, enabled true rarity scaling, and gave all 6 bosses distinct beat-coupled signature attack decks + On-Beat Active Boost bonuses.',
      'Added paywall-ready Satchel Auto-Synergy solver (unlocked for playtest), mobile touch-Rotate drag controls, Forge Infuse iLv & non-destructive Mythic Imbue, 3 rotating Shard-refreshable Broadcast Bounties, 6-tier achievements up to 100,000 kills, per-level Risk unlocks, 3-tier highbrow extraction verdicts, and post-run Sanctuary badges (including Satchel).',
      'Fixed Stars sprite-load crashes, Sanctuary Portal tap hitbox, mid-run Salvage duplication exploit, 60fps canvas GC/shadowBlur bottlenecks, sprite chroma-key halos, shared SettingsPanel with Master Volume, Inter + Cinzel brand typography, hardened checksummed saves, and clean PWA packaging.',
    ],
  },
  {
    version: '0.9.7',
    date: 'Dec 2026',
    title: 'Unified Painted-Ink Gothic Arenas & Highbrow Verdicts',
    status: 'Previous Build',
    highlights: [
      'Replaced procedural polygon arenas with bespoke painted-ink gothic battlegrounds for both Feed King (Chasm Clifftop Courtyard) and Fateful (Stormy Night Emergency Room Ward), matching the exact illustration craft of the Startup Splash and Sanctuary.',
      'Added matching painted-ink Y-sorted depth props (broken mossy gothic stone planters and weathered rolling hospital gurneys) with 1:1 calibrated cliff/wall collision and pixel-locked extraction rifts masked strictly inside the northern stone archway and EXIT double doors.',
      'Upgraded Run End death screens with 40 non-repeating, track-specific highbrow condescending verdicts tailored to Feed King and Fateful across early, boss, encore, and standard runs.',
      'Retired 75 KB of obsolete procedural polygon code while preserving track-scoped bitmap streaming for lean, crash-free Sanctuary transitions.',
    ],
  },
  {
    version: '0.9.6',
    date: 'Dec 2026',
    title: 'Gothic Cast Remake, Archway Rift & Synergy Mastery',
    status: 'Previous Build',
    highlights: [
      'Unified GlitchBorn gothic typography & stylized colors across every UI panel, star explanation, HUD bar, and combat readout, paired with painted gothic sprites for the Hero, Lager Bot, Lilbot, all foes, all bosses, and Blood-Obsidian Risk Shrines.',
      'Rebuilt the Track Portal as a live swirling purple arcane gateway directly inside the Sanctuary stone archway, and added Blood-Obsidian Risk Shrine curse/reward previews with a 2.5s stand-in-circle ignition ritual.',
      'Fixed the Satchel overlap/infinite stash-equip exploit and added live drag-and-hold synergy previews showing matching relics and Resonance links while positioning pieces.',
      'Reworked Constellation stars to 1→2→3→4→5 SP linear costs with Character Level tier gates (Lv 1/5/10/15), branch completion, the Twin Mythic Conduit Keystone, per-skill synergy rarity caps, and a progressive 5-Seal stacked Rift Contract unlock ladder.',
    ],
  },
  {
    version: '0.9.5',
    date: 'Dec 2026',
    title: 'Gothic Artifacts, Synergy Balance & Longevity',
    status: 'Previous Build',
    highlights: [
      'Replaced square dock tiles, HUD controls, and minimap with bespoke painted gothic emblems, sculpted frames, and a circular astrolabe compass.',
      'Fixed 3-cell L-shaped books & relics so their art and badges stay strictly inside their 3 occupied squares with zero corner overlap.',
      'Overhauled Constellation pricing to a steep exponential per-tier curve, added Satchel Resonance & 12 Cross-Skill Combos, and balanced Guaranteed-Crit capstones with a 70% base Lv1 Crit DMG trade-off that still scales 100% with Crit gear.',
      'Added Forge Sealed-Affix Reforging, 5 toggleable Gothic Risk Contracts, and Per-Track Mastery Ranks & Encore Milestones.',
    ],
  },
  {
    version: '0.9.4',
    date: 'Dec 2026',
    title: 'Startup Continuity & Touch Feel',
    status: 'Previous Build',
    highlights: [
      'Added full-art Sanctuary startup & loading screen with live build status and update notes.',
      'Upgraded Android thumbstick to zero-lag dynamic-follow steering with presets and 85%–160% fine scale.',
      'Reset test progression cleanly to Level 1 with clear overall XP tracking and two-tap save reset.',
    ],
  },
  {
    version: '0.9.3',
    date: 'Nov 2026',
    title: 'Portrait Sanctuary & Reliquary Art',
    status: 'Previous Build',
    highlights: [
      'Rebuilt lobby around portrait-first Android ergonomics with bespoke painted Sanctuary landmarks.',
      'Added one-tap Claim All across Foes, Achievements, Tactical Unlocks, and Bounties.',
      'Replaced Glitched Chests with Iron-Bound Cursed Reliquaries and soft-edge arcane typography.',
    ],
  },
  {
    version: '0.9.2',
    date: 'Nov 2026',
    title: 'Beat-Synced Waves & Solid Cliffs',
    status: 'Previous Build',
    highlights: [
      'Synced enemy ambushes and chorus surge drops directly to each song’s beat structure.',
      'Replaced Phantom Orbit with Floating Runic Saw-Glaives and sealed cliff boundaries.',
      'Softened menus and removed hard colored borders across every Sanctuary screen.',
    ],
  },
];
