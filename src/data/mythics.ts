import { CoreSkillId } from './skills';

export type MythicPowerId =
  | 'PrismFracture'
  | 'TeslaSingularity'
  | 'CinderCrown'
  | 'PlagueSovereign'
  | 'EventHorizon'
  | 'PhantomHalo'
  | 'ExecutionerRail'
  | 'VoltaicHarness'
  | 'ReaperButcher'
  | 'OverclockHeart';

export interface MythicPowerMeta {
  id: MythicPowerId;
  name: string;
  targetSkill: CoreSkillId | 'ActiveBoost';
  description: string;
  accent: string;
}

export const ALL_MYTHIC_POWER_IDS: MythicPowerId[] = [
  'PrismFracture',
  'TeslaSingularity',
  'CinderCrown',
  'PlagueSovereign',
  'EventHorizon',
  'PhantomHalo',
  'ExecutionerRail',
  'VoltaicHarness',
  'ReaperButcher',
  'OverclockHeart',
];

export const MYTHIC_POWERS: Record<MythicPowerId, MythicPowerMeta> = {
  PrismFracture: {
    id: 'PrismFracture',
    name: 'Prism Fracture',
    targetSkill: 'GlitchBolt',
    description: 'Glitch Bolt splits into 3 ricocheting shards on hit and scorches a brief glitch trail.',
    accent: '#38BDF8',
  },
  TeslaSingularity: {
    id: 'TeslaSingularity',
    name: 'Tesla Singularity',
    targetSkill: 'VoidSpark',
    description: 'Void Spark loops back to the first target every cast for a 155% overload blast.',
    accent: '#A855F7',
  },
  CinderCrown: {
    id: 'CinderCrown',
    name: 'Cinder Crown',
    targetSkill: 'EmberHex',
    description: 'Ember Hex blasts deal +45% molten damage and apply 2.5s slow burn.',
    accent: '#F97316',
  },
  PlagueSovereign: {
    id: 'PlagueSovereign',
    name: 'Plague Sovereign',
    targetSkill: 'BlightOrb',
    description: 'Blight Orbs burst slain foes into homing toxic shockwaves.',
    accent: '#4ADE80',
  },
  EventHorizon: {
    id: 'EventHorizon',
    name: 'Event Horizon',
    targetSkill: 'RiftPulse',
    description: 'Rift Pulse pulls enemies inward before detonating a second compressed nova.',
    accent: '#C084FC',
  },
  PhantomHalo: {
    id: 'PhantomHalo',
    name: 'Phantom Halo',
    targetSkill: 'PhantomOrbit',
    description: 'Activating your Boost fires an outward spiral volley of 6 piercing spectral blades.',
    accent: '#60A5FA',
  },
  ExecutionerRail: {
    id: 'ExecutionerRail',
    name: 'Executioner Rail',
    targetSkill: 'RivetShot',
    description: 'Every 3rd Rivet Shot fires a 180% hyper-piercing rail slug.',
    accent: '#FBBF24',
  },
  VoltaicHarness: {
    id: 'VoltaicHarness',
    name: 'Voltaic Harness',
    targetSkill: 'CableLash',
    description: 'Cable Lash shocks all nearby enemies for 35% bonus voltaic arc damage.',
    accent: '#34D399',
  },
  ReaperButcher: {
    id: 'ReaperButcher',
    name: 'Reaper Butcher',
    targetSkill: 'PhysicalStab',
    description: 'Physical Stab launches a forward crescent shockwave and executes non-boss foes under 16% HP.',
    accent: '#F43F5E',
  },
  OverclockHeart: {
    id: 'OverclockHeart',
    name: 'Overclock Heart',
    targetSkill: 'ActiveBoost',
    description: 'Triggering Beat Boost grants 3.5s overdrive speed and shaves 0.55s Boost CD per kill.',
    accent: '#FF4D94',
  },
};
