import React, { useState } from 'react';
import {
  ExternalLink,
  Flame,
  HeartPulse,
  Lock,
  Music2,
  RefreshCw,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { RELEASE_FLAGS } from '../config/releaseFlags';
import {
  ActiveBoostKind,
  BackpackItemInstance,
  CoreSkillId,
  ExtractVerdictTier,
  LevelUpDraftMode,
  MAX_ACTIVE_SKILLS,
  MAX_SYNERGIES_PER_SKILL,
  PlayerProfile,
  RARITY_META,
  RarityTier,
  RolledSynergyCard,
  SYNERGY_RARITY_CAPS,
  StarterRuneType,
  TrackLevelDef,
} from '../data/types';
import { ITEM_DEF_MAP } from '../data/items';
import { ACTIVE_BOOSTS, CORE_SKILLS } from '../data/skills';
import { useGothicUnitThumb } from '../engine/GothicUnitSprites';
import { GothicFiligreeFrame } from './GothicFiligreeFrame';
import { GothicItemIcon } from './GothicItemIcon';
import { SettingsPanel } from './SettingsPanel';
import { SkillSpriteIcon, SkillSpriteKey } from './SkillSpriteIcon';

/**
 * EXCLUSIVE STARTER RUNE SELECTION (Zero-Scroll Android Ready):
 * Uses bespoke Skill Sprite Medallions & unified per-skill colors.
 */
export const StarterSelectModal: React.FC<{
  track: TrackLevelDef;
  onPick: (starter: StarterRuneType) => void;
  onCancel?: () => void;
}> = ({ track, onPick, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/92 p-2 sm:p-4">
    <GothicFiligreeFrame
      title="Attune Starter Rune"
      subtitle={`${track.archiveCode} · ${track.displayName}`}
      shapeVariant="portal"
      maxWidthClass="max-w-2xl"
      onClose={onCancel}
      closeLabel="Back"
    >
      <div className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-[#161024]/90 px-3 py-2 text-center text-[11px] text-[#E9D5FF] sm:text-xs">
        <Lock className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
        <span>
          Exclusive Oath: Choosing one{' '}
          <strong className="text-[#F59E0B]">seals the other</strong> for this run. Max{' '}
          {MAX_ACTIVE_SKILLS} skills · {MAX_SYNERGIES_PER_SKILL} synergies each.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        <button
          type="button"
          onClick={() => onPick('GlitchBolt')}
          className="tarot-card group flex flex-col gap-2.5 p-4 text-left cursor-pointer"
          style={{
            background:
              'radial-gradient(ellipse at 18% 12%, rgba(168, 85, 247, 0.2), transparent 62%), linear-gradient(180deg, rgba(24,20,40,0.96) 0%, rgba(11,9,20,0.98) 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), 0 12px 28px rgba(0,0,0,0.72)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-display text-base font-bold text-[#A855F7] sm:text-lg">
                Glitch Bolt
              </span>
              <div className="font-mono-num text-[10px] font-semibold text-[#D8B4FE]">
                0 MP · MAGIC LANCE · MANA SIPHON
              </div>
            </div>
            <SkillSpriteIcon spriteKey="GlitchBolt" size={50} ringColor="#A855F7" active />
          </div>
          <p className="text-xs leading-relaxed text-[#D6CEEA]">
            Auto-aimed astral-violet lances with Mana Siphon on hit. Unlocks 12 varied synergies + 3
            Mythic Capstones.
          </p>
          <div className="mt-auto border-t border-white/[0.06] pt-2 text-[11px] font-semibold text-[#9B95B0]">
            Seals Physical Stab for this run
          </div>
        </button>

        <button
          type="button"
          onClick={() => onPick('PhysicalStab')}
          className="tarot-card group flex flex-col gap-2.5 p-4 text-left cursor-pointer"
          style={{
            background:
              'radial-gradient(ellipse at 18% 12%, rgba(244, 63, 94, 0.2), transparent 62%), linear-gradient(180deg, rgba(26,18,32,0.96) 0%, rgba(12,9,18,0.98) 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), 0 12px 28px rgba(0,0,0,0.72)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-display text-base font-bold text-[#F43F5E] sm:text-lg">
                Physical Stab
              </span>
              <div className="font-mono-num text-[10px] font-semibold text-[#FDA4AF]">
                0 MP · 90° CRESCENT CLEAVE · MANA SIPHON
              </div>
            </div>
            <SkillSpriteIcon spriteKey="PhysicalStab" size={50} ringColor="#F43F5E" active />
          </div>
          <p className="text-xs leading-relaxed text-[#D6CEEA]">
            Tight 90° obsidian crimson-steel slash that carves packs in front and restores Mana.
            Unlocks 12 synergies + 3 Mythic Capstones.
          </p>
          <div className="mt-auto border-t border-white/10 pt-2 text-[11px] font-semibold text-[#9B95B0]">
            Seals Glitch Bolt for this run
          </div>
        </button>
      </div>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="stone-button mt-3 min-h-[42px] w-full font-display text-xs font-semibold text-[#D6CEEA] cursor-pointer"
        >
          Back to Sanctuary
        </button>
      )}
    </GothicFiligreeFrame>
  </div>
);

/**
 * ZERO-SCROLL ANDROID LEVEL-UP ATTUNEMENT MODAL
 * - All 3 draft cards fit simultaneously inside 100dvh with ZERO scrolling on Android portrait & landscape
 * - Every card displays its attached skill's custom Sprite Medallion & per-skill color identity
 * - Active Boost cards have been permanently removed from the level-up pool
 */
export const LevelUpModal: React.FC<{
  level: number;
  draftMode: LevelUpDraftMode;
  cards: RolledSynergyCard[];
  freeRerolls: number;
  activeSkillsCount: number;
  maxSkills: number;
  skillSynergyCounts: Partial<Record<CoreSkillId, number>>;
  skillSynergyRarityCounts?: Partial<Record<CoreSkillId, Partial<Record<RarityTier, number>>>>;
  dualMythicSkillId?: CoreSkillId | null;
  hasTwinMythicKeystone?: boolean;
  onSelect: (card: RolledSynergyCard) => void;
  onReroll: () => void;
  onAdReroll?: () => void;
  onSkipToSynergies?: () => void;
}> = ({
  level,
  draftMode,
  cards,
  freeRerolls,
  activeSkillsCount,
  maxSkills,
  skillSynergyCounts,
  skillSynergyRarityCounts,
  dualMythicSkillId,
  hasTwinMythicKeystone = false,
  onSelect,
  onReroll,
  onAdReroll,
  onSkipToSynergies,
}) => {
  const isSkillUnlockDraft = draftMode === 'skill_unlock' || draftMode === 'fallback_unlock';
  const modalTitle =
    draftMode === 'skill_unlock'
      ? `Level ${level} · Learn a New Skill`
      : draftMode === 'fallback_unlock'
        ? `Level ${level} · Owned Synergies Maxed`
        : draftMode === 'fallback_stat'
          ? `Level ${level} · Core Stat Ascension`
          : `Level ${level} · Owned-Skill Upgrades`;

  const modalSubtitle =
    draftMode === 'skill_unlock'
      ? `Milestone Slot ${Math.min(maxSkills, activeSkillsCount + 1)}/${maxSkills} · Pick a new skill to add, or keep your current skills and roll synergies instead`
      : draftMode === 'fallback_unlock'
        ? `Current skills maxed · Learn Slot ${Math.min(maxSkills, activeSkillsCount + 1)}/${maxSkills} to keep scaling`
        : draftMode === 'fallback_stat'
          ? `All ${activeSkillsCount}/${maxSkills} skills maxed · Draft permanent combat stats`
          : `Active Skills ${activeSkillsCount}/${maxSkills} · Strictly upgrades for skills you already own`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/92 p-1.5 sm:p-4">
      <GothicFiligreeFrame
        title={modalTitle}
        subtitle={modalSubtitle}
        shapeVariant={isSkillUnlockDraft ? 'portal' : 'crest'}
        maxWidthClass="max-w-4xl"
        headerRight={
          <div className="flex items-center gap-1.5">
            {draftMode === 'skill_unlock' && onSkipToSynergies && (
              <button
                type="button"
                onClick={onSkipToSynergies}
                className="stone-button flex min-h-[38px] items-center gap-1.5 px-2.5 text-[11px] font-bold text-[#4ADE80] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Synergies</span>
              </button>
            )}
            {freeRerolls === 0 && onAdReroll ? (
              <button
                type="button"
                onClick={onAdReroll}
                className="stone-button-acid flex min-h-[38px] items-center gap-1.5 px-2.5 text-[10px] font-extrabold text-white cursor-pointer sm:text-[11px]"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>BONUS REROLL (AD)</span>
                {!RELEASE_FLAGS.ADS_LIVE_MODE && (
                  <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#BBF7D0]">
                    [PLAYTEST FREE]
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onReroll}
                disabled={freeRerolls <= 0}
                className="stone-button flex min-h-[38px] items-center gap-1.5 px-2.5 text-[11px] font-bold text-[#F3EFFF] disabled:opacity-45 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#C084FC]" />
                <span>Reroll ({freeRerolls})</span>
              </button>
            )}
          </div>
        }
      >
        {/* Portrait-Native 3-Card Deck: Crisp vertical stack inside mobile & centered portrait frame */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto pr-0.5">
          {cards.map((card) => {
            const meta = RARITY_META[card.rarity];
            const skillId: CoreSkillId | undefined =
              card.def.requiresSkill ??
              (card.def.skillTag && card.def.skillTag in CORE_SKILLS
                ? (card.def.skillTag as CoreSkillId)
                : undefined);
            const secondSkillId = card.def.requiresSecondSkill;
            const skillMeta = skillId ? CORE_SKILLS[skillId] : null;
            const secondSkillMeta = secondSkillId ? CORE_SKILLS[secondSkillId] : null;
            const currentSyn = skillId ? skillSynergyCounts[skillId] ?? 0 : 0;
            const currentRarityCount = skillId
              ? (skillSynergyRarityCounts?.[skillId]?.[card.rarity] ?? 0)
              : 0;
            const baseRarityCap = SYNERGY_RARITY_CAPS[card.rarity] ?? 5;
            const effectiveRarityCap =
              card.rarity === 'Mythic' &&
              skillId &&
              hasTwinMythicKeystone &&
              (!dualMythicSkillId || dualMythicSkillId === skillId)
                ? 2
                : baseRarityCap;

            const spriteKey: SkillSpriteKey = skillId
              ? skillId
              : card.def.category === 'CoreStat'
                ? 'Vitals'
                : card.def.category === 'Combo'
                  ? 'Extraction'
                  : 'Offense';

            const attachColor = card.def.isMythicCapstone
              ? '#FF4D94'
              : skillMeta?.color ?? meta.color;

            let kindLine = card.def.category.toUpperCase();
            if (card.def.isSkillUnlock && skillMeta) {
              kindLine = `NEW SKILL · SLOT ${Math.min(maxSkills, activeSkillsCount + 1)}/${maxSkills}`;
            } else if (card.def.category === 'Combo' && skillMeta && secondSkillMeta) {
              kindLine = `COMBO · ${skillMeta.name.toUpperCase()} + ${secondSkillMeta.name.toUpperCase()}`;
            } else if (card.def.category === 'Combo' && skillMeta) {
              kindLine = `COMBO · ${skillMeta.name.toUpperCase()}`;
            } else if (card.def.isMythicCapstone && skillMeta) {
              kindLine = `MYTHIC · ${skillMeta.name.toUpperCase()} (${currentRarityCount + 1}/${effectiveRarityCap}${effectiveRarityCap === 2 ? ' TWIN' : ''})`;
            } else if (skillMeta) {
              kindLine = `${skillMeta.name.toUpperCase()} · ${currentSyn + 1}/${MAX_SYNERGIES_PER_SKILL} · ${card.rarity.toUpperCase()} ${currentRarityCount + 1}/${effectiveRarityCap}`;
            } else if (card.def.category === 'CoreStat') {
              kindLine = 'CORE STAT';
            }

            return (
              <button
                key={card.def.id}
                type="button"
                onClick={() => onSelect(card)}
                className="tarot-card flex flex-row items-center gap-3 p-3 text-left cursor-pointer"
                style={{
                  background: `radial-gradient(ellipse at 20% 12%, ${attachColor}24, transparent 62%), linear-gradient(180deg, rgba(24,20,38,0.97) 0%, rgba(11,9,20,0.99) 100%)`,
                  boxShadow: card.def.isMythicCapstone
                    ? 'inset 0 1px 0 rgba(255,255,255,0.08), 0 0 26px rgba(255, 77, 148, 0.24), 0 14px 30px rgba(0,0,0,0.72)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.06), 0 12px 28px rgba(0,0,0,0.72)',
                }}
              >
                <div className="flex shrink-0 flex-col items-center">
                  <SkillSpriteIcon
                    spriteKey={spriteKey}
                    size={50}
                    ringColor={attachColor}
                    active
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span
                      className="truncate font-mono-num text-[10px] font-extrabold"
                      style={{ color: attachColor }}
                    >
                      {kindLine}
                    </span>
                    <span
                      className="font-mono-num text-[10px] font-extrabold"
                      style={{ color: meta.color }}
                    >
                      [{meta.emblem}] {card.rarity}
                    </span>
                  </div>

                  <h3
                    className="font-glitch text-sm font-bold leading-snug"
                    style={{ color: card.def.isMythicCapstone ? '#FF4D94' : '#FAF5FF' }}
                  >
                    {card.displayTitle}
                  </h3>

                  <p className="mt-0.5 text-[11px] leading-snug text-[#F3E7D3]">
                    {card.displayDescription}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </GothicFiligreeFrame>
    </div>
  );
};

/**
 * EXTRACTION DECISION MODAL:
 * Supports BOTH:
 * 1) 50% Halfway Extraction Portal (Extract & Bank Loot vs Stay & Fight Main Boss)
 * 2) Post-Boss Extraction Beacon (Extract & Bank Loot vs Encore Loop N+1)
 */
export const ExtractionPromptModal: React.FC<{
  track: TrackLevelDef;
  loopNumber: number;
  wasMonsterBoss: boolean;
  isHalfwayPortal?: boolean;
  unextractedCount: number;
  onExtract: () => void;
  onEncore: () => void;
  onContinueRun?: () => void;
}> = ({
  track,
  loopNumber,
  wasMonsterBoss,
  isHalfwayPortal = false,
  unextractedCount,
  onExtract,
  onEncore,
  onContinueRun,
}) => {
  const vaultChestThumb = useGothicUnitThumb('vault_chest');
  return (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/92 p-3">
    <GothicFiligreeFrame
      title={isHalfwayPortal ? 'Halfway Extraction Portal' : 'Extraction Beacon Open'}
      subtitle={
        isHalfwayPortal
          ? `50% MID-SONG PORTAL · ${track.displayName.toUpperCase()}`
          : wasMonsterBoss
            ? 'ENCORE MONSTER SLAIN'
            : `${track.displayName.toUpperCase()} BOSS DEFEATED`
      }
      accentHex="#F59E0B"
      shapeVariant="portal"
      maxWidthClass="max-w-2xl"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          className="relic-medallion relative flex h-32 w-32 items-center justify-center overflow-hidden p-2.5"
          style={{
            background:
              'radial-gradient(circle, rgba(245,158,11,0.24) 0%, rgba(168,85,247,0.22) 48%, rgba(12,9,22,0.92) 74%, transparent 100%)',
            boxShadow: '0 0 34px rgba(139,92,246,0.3)',
          }}
        >
          {vaultChestThumb && (
            <img
              src={vaultChestThumb}
              alt="Cursed Reliquary"
              className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
              referrerPolicy="no-referrer"
            />
          )}
        </div>

        <div className="w-full">
          {isHalfwayPortal ? (
            <p className="text-xs leading-relaxed text-[#D6CEEA]">
              You channeled the <strong className="text-[#FBBF24]">Halfway Rift Portal</strong>.
              Safely bank 100% of your run XP and{' '}
              <strong className="text-[#F59E0B]">
                {unextractedCount} unextracted relic{unextractedCount === 1 ? '' : 's'}
              </strong>{' '}
              now — or push onward into the{' '}
              <span className="font-bold text-[#FB7185]">escalated second half & 90% Main Boss</span> for deeper Mythic
              Reliquary rewards.
            </p>
          ) : (
            <p className="text-xs leading-relaxed text-[#D6CEEA]">
              Bank 100% of your run XP and{' '}
              <strong className="text-[#F59E0B]">
                {unextractedCount} unextracted relic{unextractedCount === 1 ? '' : 's'}
              </strong>{' '}
              now — or push into{' '}
              <span className="font-bold text-[#FF4D94]">Encore Loop {loopNumber + 1}</span> for
              peak Legendary & Mythic loot odds.
            </p>
          )}

          <div className="mt-4 grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={onExtract}
              className="stone-button-primary flex min-h-[48px] items-center justify-center gap-2 text-xs font-extrabold text-white cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              EXTRACT & BANK LOOT
            </button>
            {isHalfwayPortal && onContinueRun ? (
              <button
                type="button"
                onClick={onContinueRun}
                className="stone-button-crimson flex min-h-[48px] items-center justify-center gap-2 text-xs font-extrabold text-white cursor-pointer"
              >
                <Swords className="h-4 w-4" />
                STAY & FIGHT BOSS
              </button>
            ) : (
              <button
                type="button"
                onClick={onEncore}
                className="stone-button-crimson flex min-h-[48px] items-center justify-center gap-2 text-xs font-extrabold text-white cursor-pointer"
              >
                <Flame className="h-4 w-4" />
                ENCORE LOOP {loopNumber + 1}
              </button>
            )}
          </div>
        </div>
      </div>
    </GothicFiligreeFrame>
  </div>
  );
};

/**
 * PAUSE STACK & OPTIONS SUB-PANEL (Zero-Scroll Android Ready)
 */
export const PauseModal: React.FC<{
  profile: PlayerProfile;
  onChangeSettings: (patch: Partial<PlayerProfile>) => void;
  onResume: () => void;
  onOpenBackpack: () => void;
  onOpenTotals: () => void;
  onQuitToHub: () => void;
}> = ({ profile, onChangeSettings, onResume, onOpenBackpack, onOpenTotals, onQuitToHub }) => {
  const [view, setView] = useState<'menu' | 'options'>('menu');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/88 p-3">
      <GothicFiligreeFrame
        title={view === 'menu' ? 'Run Paused' : 'Options'}
        subtitle={
          view === 'menu'
            ? 'PAUSE ❚❚ // Combat frozen · Audio paused'
            : 'Audio mix, VHS broadcast FX & thumbstick controls'
        }
        shapeVariant="crest"
        onClose={onResume}
        closeLabel="Resume"
        maxWidthClass="max-w-md"
      >
        {view === 'menu' ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="stone-button-primary min-h-[46px] font-display text-sm font-bold tracking-wider text-white cursor-pointer"
            >
              Resume Crypt Run
            </button>
            <button
              type="button"
              onClick={onOpenTotals}
              className="stone-button min-h-[44px] font-display text-sm font-semibold text-[#E9D5FF] cursor-pointer"
            >
              Character & Active Effects
            </button>
            <button
              type="button"
              onClick={onOpenBackpack}
              className="stone-button min-h-[44px] font-display text-sm font-semibold text-[#F59E0B] cursor-pointer"
            >
              Glitch-Satchel & Run Haul
            </button>
            <button
              type="button"
              onClick={() => setView('options')}
              className="stone-button flex min-h-[44px] items-center justify-center gap-2 font-display text-sm font-semibold text-[#D6CEEA] cursor-pointer"
            >
              <Settings className="h-4 w-4 text-[#C084FC]" />
              Options
            </button>
            <button
              type="button"
              onClick={onQuitToHub}
              className="stone-button min-h-[44px] font-display text-sm font-semibold text-[#FB7185] cursor-pointer"
            >
              Retreat to Sanctuary
            </button>
          </div>
        ) : (
          <SettingsPanel
            profile={profile}
            onChangeSettings={onChangeSettings}
            footer={
              <button
                type="button"
                onClick={() => setView('menu')}
                className="stone-button-primary mt-1 min-h-[44px] w-full font-display text-sm font-bold text-white cursor-pointer"
              >
                Back to Pause Menu
              </button>
            }
          />
        )}
      </GothicFiligreeFrame>
    </div>
  );
};

// Session non-repeat history per track so highbrow verdicts stay razor-fresh across reruns
const recentVerdictHistory: Record<string, string[]> = {};

function selectTrackDeathVerdict(
  track: TrackLevelDef,
  deathContext: 'early_death' | 'boss_death' | 'encore_death' | 'standard' = 'standard',
): { header: string; quip: string } {
  const catalog = track.deathVerdicts ?? [];
  if (catalog.length === 0) {
    return {
      header: 'UNREMARKABLE EXPIRATION',
      quip: track.deathQuips[0] ?? 'Another regrettably predictable conclusion.',
    };
  }

  const historyKey = `${track.trackId}:death`;
  const history = recentVerdictHistory[historyKey] ?? [];
  const contextual =
    deathContext !== 'standard'
      ? catalog.filter((v) => v.context === deathContext)
      : catalog.filter((v) => !v.context || v.context === 'standard');

  // Prefer contextual verdicts when applicable, otherwise draw from the full track deck
  const primaryPool = contextual.length > 0 ? contextual : catalog;
  const freshPrimary = primaryPool.filter((v) => !history.includes(v.header));
  const freshAny = catalog.filter((v) => !history.includes(v.header));
  const pool = freshPrimary.length > 0 ? freshPrimary : freshAny.length > 0 ? freshAny : catalog;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  const nextHistory = [...history, picked.header].slice(-Math.min(10, Math.max(1, catalog.length - 1)));
  recentVerdictHistory[historyKey] = nextHistory;
  return picked;
}

function selectTrackExtractVerdict(
  track: TrackLevelDef,
  tier: 'early' | 'first_boss' | 'post_boss',
): { header: string; quip: string } {
  if (tier === 'first_boss' && track.firstBossExtractVerdict) {
    return track.firstBossExtractVerdict;
  }

  const catalog =
    tier === 'early'
      ? (track.earlyExtractVerdicts ?? [])
      : (track.postBossExtractVerdicts ?? []);

  if (catalog.length === 0) {
    return {
      header: tier === 'early' ? 'A PREMATURE DEPARTURE' : 'ARCHIVE SECURED',
      quip: track.extractQuips[0] ?? 'Extraction logged.',
    };
  }

  const historyKey = `${track.trackId}:extract:${tier}`;
  const history = recentVerdictHistory[historyKey] ?? [];
  const fresh = catalog.filter((v) => !history.includes(v.header));
  const pool = fresh.length > 0 ? fresh : catalog;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const nextHistory = [...history, picked.header].slice(-Math.min(4, Math.max(1, catalog.length - 1)));
  recentVerdictHistory[historyKey] = nextHistory;
  return picked;
}

function resolveDamageDisplayName(skillKey: string): string {
  if (skillKey in CORE_SKILLS) {
    return CORE_SKILLS[skillKey as CoreSkillId].name;
  }
  if (skillKey in ACTIVE_BOOSTS) {
    return ACTIVE_BOOSTS[skillKey as ActiveBoostKind].name;
  }
  return skillKey;
}

/**
 * EXTRACTION COMPLETE / SIGNAL LOST SUMMARY (Zero-Scroll Android Ready)
 */
export const RunEndModal: React.FC<{
  extracted: boolean;
  track: TrackLevelDef;
  kills: number;
  xpEarned: number;
  salvageShards?: number;
  bankedLoot: BackpackItemInstance[];
  damageBySkill: Record<string, number>;
  deathContext?: 'early_death' | 'boss_death' | 'encore_death' | 'standard';
  extractTier?: ExtractVerdictTier;
  levelBefore?: number;
  levelAfter?: number;
  overallXp?: number;
  overallXpToNext?: number;
  canRewardedRevive?: boolean;
  onRewardedRevive?: () => void;
  canRewardedBoost?: boolean;
  rewardedBoostApplied?: boolean;
  onRewardedBoost?: () => void;
  onReturnHub: () => void;
  onPlayAgain: () => void;
}> = ({
  extracted,
  track,
  kills,
  xpEarned,
  salvageShards,
  bankedLoot,
  damageBySkill,
  deathContext = 'standard',
  extractTier,
  levelBefore,
  levelAfter,
  overallXp,
  overallXpToNext,
  canRewardedRevive = false,
  onRewardedRevive,
  canRewardedBoost = false,
  rewardedBoostApplied = false,
  onRewardedBoost,
  onReturnHub,
  onPlayAgain,
}) => {
  const vaultChestThumb = useGothicUnitThumb('vault_chest');
  const resolvedTier: ExtractVerdictTier =
    !extracted || extractTier === 'failed'
      ? 'failed'
      : extractTier === 'first_boss' || extractTier === 'early' || extractTier === 'post_boss'
        ? extractTier
        : 'post_boss';

  // Freeze the selected highbrow verdict for the lifetime of this RunEndModal mount
  const [verdict] = useState<{ header: string; quip: string }>(() =>
    resolvedTier === 'failed'
      ? selectTrackDeathVerdict(track, deathContext)
      : selectTrackExtractVerdict(track, resolvedTier),
  );
  const sortedDmg = Object.entries(damageBySkill)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxDmg = sortedDmg[0]?.[1] ?? 1;
  const leveledUp =
    typeof levelBefore === 'number' && typeof levelAfter === 'number' && levelAfter > levelBefore;
  const xpProgressPct =
    typeof overallXp === 'number' && typeof overallXpToNext === 'number' && overallXpToNext > 0
      ? Math.max(0, Math.min(100, (overallXp / overallXpToNext) * 100))
      : null;

  const isFirstBoss = resolvedTier === 'first_boss';
  const isEarlyExtract = resolvedTier === 'early';
  const frameTitle = !extracted
    ? 'Signal Terminated'
    : isFirstBoss
      ? 'First Sovereign Felled'
      : isEarlyExtract
        ? 'Early Extraction'
        : 'Extraction Complete';
  const frameAccent = !extracted
    ? '#E11D48'
    : isFirstBoss
      ? '#FBBF24'
      : isEarlyExtract
        ? '#F59E0B'
        : '#C084FC';
  const verdictHeaderColor = !extracted
    ? '#FDE68A'
    : isFirstBoss
      ? '#FDE68A'
      : isEarlyExtract
        ? '#FDBA74'
        : '#E9D5FF';
  const showShards = typeof salvageShards === 'number';
  const vhsBroadcastStamp = extracted
    ? 'PLAYBACK COMPLETE // TAPE EXTRACTED'
    : 'NO SIGNAL // TAPE EJECTED';
  const vhsTrackLine = `${track.channelLabel ?? 'CH-01'} • ${track.tapeCode ?? track.archiveCode} · ${track.displayName}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/94 p-2 sm:p-4">
      <GothicFiligreeFrame
        title={frameTitle}
        subtitle={vhsTrackLine}
        accentHex={frameAccent}
        shapeVariant={extracted ? 'portal' : 'crest'}
        maxWidthClass="max-w-2xl"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="verdict-plaque flex flex-col items-center justify-center gap-1.5 px-4 py-3 text-center">
            <div
              className={`vhs-osd-font inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9.5px] font-bold ${
                extracted
                  ? 'border-[#C084FC]/30 bg-[#140E24]/85 text-[#D8B4FE]'
                  : 'border-[#E11D48]/35 bg-[#1B0912]/85 text-[#FDA4AF]'
              }`}
            >
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  extracted ? 'bg-[#4ADE80]' : 'bg-[#E11D48]'
                }`}
                aria-hidden="true"
              />
              <span>{vhsBroadcastStamp}</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              {extracted ? (
                <Sparkles
                  className="h-5 w-5 shrink-0"
                  style={{ color: isFirstBoss ? '#FBBF24' : isEarlyExtract ? '#F59E0B' : '#C084FC' }}
                />
              ) : (
                <Skull className="h-5 w-5 shrink-0 text-[#E11D48]" />
              )}
              <div
                className="font-glitch text-base font-extrabold tracking-[0.08em] sm:text-xl"
                style={{ color: verdictHeaderColor }}
              >
                {verdict.header}
              </div>
            </div>
            <div className="h-px w-24 bg-gradient-to-r from-transparent via-[#C49A6C]/55 to-transparent" />
            <p className="max-w-lg font-display text-xs italic leading-relaxed text-[#EFE6D8]/92 sm:text-[13px]">
              “{verdict.quip}”
            </p>
          </div>

          <div className={`grid gap-2 text-center ${showShards ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
            <div className="stone-card p-2">
              <div className="text-[10px] text-[#9B95B0]">Foes Purged</div>
              <div className="font-mono-num text-lg font-bold text-white">{kills}</div>
            </div>
            <div className="stone-card p-2">
              <div className="text-[10px] text-[#9B95B0]">Overall XP</div>
              <div className="font-mono-num text-lg font-bold text-[#4ADE80]">+{xpEarned}</div>
            </div>
            {showShards && (
              <div className="stone-card p-2">
                <div className="text-[10px] text-[#9B95B0]">Salvage Shards</div>
                <div className="font-mono-num text-lg font-bold text-[#C084FC]">
                  +{salvageShards}
                </div>
              </div>
            )}
            <div className="stone-card p-2">
              <div className="text-[10px] text-[#9B95B0]">Relics Banked</div>
              <div className="font-mono-num text-lg font-bold text-[#F59E0B]">
                {extracted ? bankedLoot.length : 0}
              </div>
            </div>
          </div>

          {typeof levelAfter === 'number' && xpProgressPct !== null && (
            <div className="stone-card px-3 py-2">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-display font-bold text-[#E9D5FF]">
                  {leveledUp
                    ? `Overall Level Up · LV ${levelBefore} → LV ${levelAfter}`
                    : `Overall Level ${levelAfter}`}
                </span>
                <span className="font-mono-num text-[10px] text-[#B8AED6]">
                  {overallXp} / {overallXpToNext} XP
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#090710]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4ADE80] via-[#A855F7] to-[#38BDF8]"
                  style={{ width: `${xpProgressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto">
            {sortedDmg.length > 0 && (
              <div className="stone-card p-2.5">
                <div className="mb-1.5 font-display text-xs font-bold text-[#F3EFFF]">
                  Damage Breakdown
                </div>
                <div className="space-y-1">
                  {sortedDmg.map(([skill, total]) => (
                    <div key={skill} className="text-[11px]">
                      <div className="flex justify-between">
                        <span className="truncate text-[#D6CEEA]">
                          {resolveDamageDisplayName(skill)}
                        </span>
                        <span className="font-mono-num text-white">
                          {Math.round(total).toLocaleString()}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#090710]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]"
                          style={{ width: `${Math.max(4, (total / maxDmg) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {extracted && bankedLoot.length > 0 && (
              <div className="stone-card p-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 font-display text-xs font-bold text-[#F59E0B]">
                  {vaultChestThumb && (
                    <img
                      src={vaultChestThumb}
                      alt="Vault Haul"
                      className="h-6 w-6 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  Secured Relics ({bankedLoot.length})
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {bankedLoot.slice(0, 6).map((item) => {
                    const def = ITEM_DEF_MAP[item.itemId];
                    const meta = RARITY_META[item.rarity];
                    if (!def) return null;
                    return (
                      <div
                        key={item.instanceId}
                        className="flex items-center gap-2 rounded-xl p-1.5 text-[11px]"
                        style={{
                          background: `radial-gradient(ellipse at 0% 50%, ${meta.color}1C, rgba(14,12,24,0.88) 72%)`,
                        }}
                      >
                        <GothicItemIcon def={def} size={28} auraColor={meta.color} />
                        <div className="min-w-0">
                          <div className="truncate font-bold" style={{ color: meta.color }}>
                            {def.displayName}
                          </div>
                          <div className="font-mono-num text-[10px] text-[#D6CEEA]">
                            {item.rarity} · T{item.tier}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* REWARDED AD ACTIONS & YOUTUBE MUSIC STREAM LINK */}
          {(() => {
            const ytMusicUrl = track.dspLinks?.youtubeMusicUrl?.trim() ?? '';
            const showYtMusic =
              RELEASE_FLAGS.YOUTUBE_MUSIC_LINKS_ENABLED && ytMusicUrl.length > 0;
            const showRevive = !extracted && canRewardedRevive && Boolean(onRewardedRevive);
            const showBoost = canRewardedBoost && !rewardedBoostApplied && Boolean(onRewardedBoost);
            if (!showRevive && !showBoost && !rewardedBoostApplied && !showYtMusic) return null;
            return (
              <div className="flex shrink-0 flex-col gap-1.5">
                {showRevive && onRewardedRevive && (
                  <button
                    type="button"
                    onClick={onRewardedRevive}
                    className="stone-button-crimson flex min-h-[46px] w-full items-center justify-center gap-2 px-3 text-xs font-extrabold tracking-wide text-white cursor-pointer sm:text-sm"
                  >
                    <HeartPulse className="h-4 w-4 shrink-0 text-[#FECDD3]" />
                    <span>1× EMERGENCY REVIVE</span>
                    {!RELEASE_FLAGS.ADS_LIVE_MODE && (
                      <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#BBF7D0]">
                        [PLAYTEST FREE]
                      </span>
                    )}
                  </button>
                )}

                {showBoost && onRewardedBoost && (
                  <button
                    type="button"
                    onClick={onRewardedBoost}
                    className="stone-button-acid flex min-h-[42px] w-full items-center justify-center gap-2 px-3 text-xs font-extrabold tracking-wide text-white cursor-pointer"
                  >
                    <Zap className="h-4 w-4 shrink-0 text-[#FEF08A]" />
                    <span>+35% REWARD BOOST</span>
                    {!RELEASE_FLAGS.ADS_LIVE_MODE && (
                      <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#BBF7D0]">
                        [PLAYTEST FREE]
                      </span>
                    )}
                  </button>
                )}

                {rewardedBoostApplied && (
                  <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#4ADE80]/30 bg-[#0F241A]/90 px-3 py-1.5 font-mono-num text-[11px] font-extrabold text-[#4ADE80]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>+35% REWARD BOOST APPLIED</span>
                  </div>
                )}

                {showYtMusic && (
                  <button
                    type="button"
                    onClick={() => window.open(ytMusicUrl, '_blank', 'noopener,noreferrer')}
                    className="stone-button flex min-h-[38px] w-full items-center justify-center gap-1.5 px-3 font-mono-num text-[11px] font-extrabold text-[#FDA4AF] cursor-pointer"
                  >
                    <Music2 className="h-3.5 w-3.5 shrink-0 text-[#F43F5E]" />
                    <span>STREAM TRACK ON YOUTUBE MUSIC</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-80" />
                  </button>
                )}
              </div>
            );
          })()}

          <div className="grid shrink-0 grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReturnHub}
              className="stone-button min-h-[46px] text-xs font-semibold text-[#F3EFFF] sm:text-sm cursor-pointer"
            >
              Return to Sanctuary
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="stone-button-primary min-h-[46px] text-xs font-bold text-white sm:text-sm cursor-pointer"
            >
              Run Again
            </button>
          </div>
        </div>
      </GothicFiligreeFrame>
    </div>
  );
};
