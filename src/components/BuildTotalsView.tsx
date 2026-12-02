import React, { useState } from 'react';
import { Check, Layers, Lock, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { BuildTotalsSnapshot, MAX_ACTIVE_SKILLS, RARITY_META } from '../data/types';
import { MYTHIC_POWERS } from '../data/items';
import { TACTICAL_ABILITIES } from '../data/glitchLore';
import { CORE_SKILLS, SKILL_TREE_NODES } from '../data/skills';
import { GothicFiligreeFrame } from './GothicFiligreeFrame';
import { SkillSpriteIcon } from './SkillSpriteIcon';
import { ActiveBoostIcon } from './ActiveBoostIcon';
import { useGothicUnitThumb } from '../engine/GothicUnitSprites';

interface BuildTotalsViewProps {
  totals: BuildTotalsSnapshot;
  section?: 'character' | 'effects' | 'all';
  isModal?: boolean;
  onClose?: () => void;
}

function fmtVal(val: number, unit: string, decimals = 0, showSign = false): string {
  const fixed = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
  if (showSign) {
    if (Math.abs(val) < 0.001) return '—';
    return `${val > 0 ? '+' : ''}${fixed}${unit}`;
  }
  return `${fixed}${unit}`;
}

/**
 * ZERO-SCROLL ANDROID CHARACTER SHEET & ACTIVE EFFECTS LEDGER
 * - Displays Hero Crest + Attribute Ledger in Character mode
 * - Displays Active Skills (with SkillSpriteIcon medallions & X/10 pips), Unlocked Keystones, Active Boost, & Drafted Synergies
 * - Uses internal tabbed panes when `section === 'all'` (mid-run modal) so ZERO outer vertical scrolling is ever required!
 */
export const BuildTotalsView: React.FC<BuildTotalsViewProps> = ({
  totals,
  section = 'all',
  isModal = false,
  onClose,
}) => {
  const [modalTab, setModalTab] = useState<'stats' | 'skills' | 'synergies'>('skills');
  const [effectsSub, setEffectsSub] = useState<'skills' | 'keystones' | 'guide'>('skills');
  const heroPortraitUrl = useGothicUnitThumb('hero_hooded');

  const activeSkillsCount = totals.skills.filter((s) => s.unlocked).length;
  const totalSynergyPicks = totals.pickedSynergies.reduce((acc, s) => acc + s.count, 0);
  const keystoneStatuses =
    totals.keystoneStatuses ??
    (totals.activeKeystones ?? []).map((ksEntry) => {
      const node = SKILL_TREE_NODES.find((n) => n.id === ksEntry || n.title === ksEntry);
      return {
        id: node?.id ?? ksEntry,
        title: node?.title ?? ksEntry,
        detail: node?.detail ?? '',
        requirementLabel: node?.keystoneRequirement?.label ?? 'Universal (Always Active)',
        active: true,
      };
    });
  const mythicStatuses =
    totals.mythicStatuses ??
    totals.activeMythics.map((m) => ({
      id: m,
      name: MYTHIC_POWERS[m].name,
      description: MYTHIC_POWERS[m].description,
      targetSkill: MYTHIC_POWERS[m].targetSkill,
      active: true,
    }));
  const activeKeystoneCount = keystoneStatuses.filter((k) => k.active).length;
  const activeTacticalAbilities = totals.activeTacticalAbilities ?? [];

  const renderCharacter = () => (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
      {/* Compact Hero Crest & Summary */}
      <div className="stone-card flex shrink-0 flex-row items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-2.5">
          <div
            className="hud-octagon flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden bg-[#090712]"
            style={{ boxShadow: '0 0 24px rgba(168, 85, 247, 0.28)' }}
          >
            {heroPortraitUrl ? (
              <img
                src={heroPortraitUrl}
                alt="GlitchBorn Survivor"
                className="h-full w-full scale-110 object-cover object-top"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="font-glitch text-sm font-black text-[#C084FC]">GB</span>
            )}
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[#F3E8FF]">
              GlitchBorn Extractor
            </h3>
            <div className="font-mono-num text-[10px] text-[#C084FC]">
              {totals.mode === 'run'
                ? `LV ${totals.level} · LOOP ${totals.loopNumber} · RISK ${totals.riskTier}`
                : `SANCTUARY LV ${totals.level} · RISK ${totals.riskTier}`}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono-num text-[10px]">
          <div className="flex justify-between gap-1.5">
            <span className="text-[#9B95B0]">Relics</span>
            <strong className="text-white">{totals.equippedItemCount}</strong>
          </div>
          <div className="flex justify-between gap-1.5">
            <span className="text-[#9B95B0]">Links</span>
            <strong className="text-[#4ADE80]">{totals.adjacencyLinks}</strong>
          </div>
          <div className="flex justify-between gap-1.5">
            <span className="text-[#9B95B0]">Skills</span>
            <strong className="text-[#38BDF8]">
              {activeSkillsCount}/{MAX_ACTIVE_SKILLS}
            </strong>
          </div>
          <div className="flex justify-between gap-1.5">
            <span className="text-[#9B95B0]">Keystones</span>
            <strong className="text-[#F59E0B]">
              {totals.mode === 'run'
                ? `${activeKeystoneCount}/${keystoneStatuses.length}`
                : keystoneStatuses.length}
            </strong>
          </div>
        </div>
      </div>

      {/* Scroll-contained Attribute Ledger */}
      <div className="stone-card flex min-h-0 flex-1 flex-col overflow-hidden p-3">
        <div className="mb-2 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-[#C084FC]" />
            <h3 className="font-display text-xs font-bold tracking-wide text-[#F3E8FF] sm:text-sm">
              Core Attribute Ledger
            </h3>
          </div>
          <span className="font-mono-num text-[10px] text-[#9B95B0]">
            Base + Tree + Satchel + Synergies
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-[11px] sm:text-xs">
            <thead className="sticky top-0 bg-[#0B0914]">
              <tr className="border-b border-white/10 font-mono-num text-[10px] text-[#9B95B0]">
                <th className="px-2 py-1.5 font-semibold">Stat</th>
                <th className="px-1.5 py-1.5 text-right font-semibold">Base</th>
                <th className="px-1.5 py-1.5 text-right font-semibold text-[#38BDF8]">Tree</th>
                <th className="px-1.5 py-1.5 text-right font-semibold text-[#F59E0B]">Bag</th>
                <th className="px-1.5 py-1.5 text-right font-semibold text-[#C084FC]">Syn</th>
                <th className="px-2 py-1.5 text-right font-bold text-[#4ADE80]">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#221C33] font-mono-num">
              {totals.stats.map((row) => (
                <tr key={row.key}>
                  <td className="px-2 py-1.5 font-sans font-semibold text-[#ECE9F5]">
                    {row.label}
                  </td>
                  <td className="px-1.5 py-1.5 text-right text-[#9B95B0]">
                    {fmtVal(row.base, row.unit, row.decimals)}
                  </td>
                  <td className="px-1.5 py-1.5 text-right text-[#38BDF8]">
                    {fmtVal(row.skillTree, row.unit, row.decimals, true)}
                  </td>
                  <td className="px-1.5 py-1.5 text-right text-[#F59E0B]">
                    {fmtVal(row.backpack, row.unit, row.decimals, true)}
                  </td>
                  <td className="px-1.5 py-1.5 text-right text-[#C084FC]">
                    {fmtVal(row.synergies, row.unit, row.decimals, true)}
                  </td>
                  <td className="px-2 py-1.5 text-right font-bold text-[#4ADE80]">
                    {fmtVal(row.total, row.unit, row.decimals)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSkillsGrid = () => (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto pr-0.5">
      {totals.skills.map((sk) => {
        const isDimmed = totals.mode === 'run' && !sk.unlocked;
        return (
          <div
            key={sk.skillId}
            className="iron-grid-cell flex flex-col gap-1.5 p-2.5"
            style={{
              opacity: isDimmed ? 0.52 : 1,
              background: sk.activeMythicName
                ? 'radial-gradient(ellipse at 0% 0%, rgba(255, 77, 148, 0.14), rgba(14, 12, 24, 0.92) 70%)'
                : sk.unlocked
                  ? `radial-gradient(ellipse at 0% 0%, ${sk.color}1A, rgba(14, 12, 24, 0.92) 72%)`
                  : undefined,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <SkillSpriteIcon
                  spriteKey={sk.skillId}
                  size={28}
                  ringColor={sk.color}
                  active={sk.unlocked}
                  dimmed={isDimmed}
                />
                <span className="truncate font-display text-xs font-bold sm:text-sm" style={{ color: sk.color }}>
                  {sk.name}
                </span>
              </div>
              <span className="shrink-0 font-mono-num text-[10px] font-bold text-[#E9D5FF]">
                {sk.unlocked
                  ? `${sk.synergyCount}/${sk.maxSynergies} Upgrades`
                  : totals.mode === 'run'
                    ? 'Not Drafted'
                    : 'Can Draft in Run'}
              </span>
            </div>

            {sk.unlocked && (
              <div className="grid grid-cols-10 gap-0.5">
                {Array.from({ length: sk.maxSynergies }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-1.5 rounded-full"
                    style={{
                      backgroundColor:
                        idx < sk.synergyCount ? sk.color : 'rgba(68, 60, 94, 0.42)',
                    }}
                  />
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-2 font-mono-num text-[10px] text-[#D6CEEA]">
              <span>Hit ~{sk.estimatedHitDamage}</span>
              <span>×{sk.synergyDamageMult.toFixed(2)} power</span>
              {sk.effectiveCooldown > 0 && <span>every {sk.effectiveCooldown}s</span>}
              {sk.backpackBonusLevels > 0 && (
                <span
                  className={
                    totals.mode === 'run' && !sk.unlocked
                      ? 'text-[#9C95B4]'
                      : 'font-bold text-[#38BDF8]'
                  }
                >
                  +{sk.backpackBonusLevels} Relic Lv
                  {totals.mode === 'run' && !sk.unlocked ? ' (activates once drafted)' : ''}
                </span>
              )}
              {totals.mode === 'run' && sk.damageDealt > 0 && (
                <span className="font-bold text-[#4ADE80]">
                  {sk.damageDealt.toLocaleString()} dmg
                </span>
              )}
            </div>

            {sk.activeMythicName && (
              <div className="flex items-center gap-1 text-[10px] text-[#FF4D94]">
                <Sparkles className="h-3 w-3 shrink-0" />
                <span className="truncate font-bold">Mythic Active: {sk.activeMythicName}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderKeystonesAndSynergies = () => (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
      {/* Equipped Active Boost */}
      <div className="iron-grid-cell flex items-center gap-2.5 p-2.5">
        <ActiveBoostIcon kind={totals.activeBoost.kind} size={46} active />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span className="font-display text-xs font-bold" style={{ color: totals.activeBoost.color }}>
              {totals.activeBoost.name}
            </span>
            <span className="font-mono-num text-[9px] font-semibold text-[#9C95B4]">
              (Manual Space / Tap Ability)
            </span>
          </div>
          <div className="font-mono-num text-[10px] text-[#D6CEEA]">
            Costs {totals.activeBoost.mpCost} MP · {totals.activeBoost.cooldown}s Cooldown · ×
            {totals.activeBoost.powerMult.toFixed(2)} Power
          </div>
        </div>
      </div>

      {/* Unlocked Constellation Keystones (with plain-English Active vs Waiting states) */}
      <div className="stone-card p-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2 font-display text-xs font-bold text-[#FBBF24]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            Constellation Keystones
          </span>
          <span className="font-mono-num text-[10px] font-bold text-[#D6CEEA]">
            {totals.mode === 'run'
              ? `${activeKeystoneCount}/${keystoneStatuses.length} Active Now`
              : `${keystoneStatuses.length} Attuned in Star Grid`}
          </span>
        </div>
        {keystoneStatuses.length === 0 ? (
          <p className="text-[11px] text-[#9B95B0]">
            Spend Skill Points on outer Keystone stars in the Stars tab to unlock big passive build changers.
          </p>
        ) : (
          <div className="space-y-1.5">
            {keystoneStatuses.map((ks) => {
              const isDormant = totals.mode === 'run' && !ks.active;
              return (
                <div
                  key={ks.id}
                  className="rounded-xl p-2.5 text-[11px]"
                  style={{
                    background: isDormant
                      ? 'rgba(18, 16, 28, 0.72)'
                      : 'radial-gradient(ellipse at 0% 0%, rgba(245, 158, 11, 0.14), rgba(20, 16, 28, 0.85) 75%)',
                    opacity: isDormant ? 0.76 : 1,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className="font-display font-bold"
                      style={{ color: isDormant ? '#B8B0CE' : '#FDE68A' }}
                    >
                      {ks.title}
                    </span>
                    {totals.mode === 'run' ? (
                      isDormant ? (
                        <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-bold text-[#9C95B4]">
                          <Lock className="h-3 w-3 shrink-0" />
                          Waiting for Skill · {ks.missingReason ?? ks.requirementLabel}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-extrabold text-[#4ADE80]">
                          <Check className="h-3 w-3 shrink-0" />
                          Active Now
                        </span>
                      )
                    ) : (
                      <span className="font-mono-num text-[10px] text-[#B8AED6]">
                        Triggers when: {ks.requirementLabel}
                      </span>
                    )}
                  </div>
                  {ks.detail && <div className="mt-0.5 text-[#D6CEEA]">{ks.detail}</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Unlocked Bestiary Tactical Abilities */}
      <div className="stone-card p-2.5">
        <div className="mb-1.5 flex items-center gap-1.5 font-display text-xs font-bold text-[#38BDF8]">
          <Zap className="h-3.5 w-3.5" />
          Permanent Tactical Abilities ({activeTacticalAbilities.length}/4)
        </div>
        {activeTacticalAbilities.length === 0 ? (
          <p className="text-[11px] text-[#9B95B0]">
            Complete mastery goals in the Bestiary or Bounties tab to unlock always-on combat passives.
          </p>
        ) : (
          <div className="space-y-1.5">
            {activeTacticalAbilities.map((abId) => {
              const ab = TACTICAL_ABILITIES[abId];
              if (!ab) return null;
              return (
                <div
                  key={abId}
                  className="rounded-xl p-2.5 text-[11px]"
                  style={{
                    background: `radial-gradient(ellipse at 0% 0%, ${ab.accent}1A, rgba(14, 16, 28, 0.85) 75%)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold" style={{ color: ab.accent }}>
                      {ab.title}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-num text-[9px] font-extrabold text-[#4ADE80]">
                      <Check className="h-2.5 w-2.5 shrink-0" />
                      Always Active
                    </span>
                  </div>
                  <div className="text-[#D6CEEA]">{ab.description}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mythic Relics & Combos */}
      {(totals.activeCombos.length > 0 || mythicStatuses.length > 0) && (
        <div className="stone-card p-2.5 text-[11px]">
          <div className="mb-1.5 font-display text-xs font-bold text-[#FF4D94]">
            Satchel Combos & Mythic Powers
          </div>
          {totals.activeCombos.map((c) => (
            <div key={c} className="mb-1 flex items-center justify-between gap-2 font-semibold text-[#C084FC]">
              <span>Satchel Adjacency Bonus: {c}</span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-extrabold text-[#4ADE80]">
                <Check className="h-3 w-3 shrink-0" />
                Active Now
              </span>
            </div>
          ))}
          <div className="space-y-1.5">
            {mythicStatuses.map((m) => {
              const isDormant = totals.mode === 'run' && !m.active;
              const targetLabel =
                m.targetSkill === 'ActiveBoost'
                  ? 'Works with your Active Boost'
                  : `Activates when ${CORE_SKILLS[m.targetSkill].name} is drafted`;
              return (
                <div
                  key={m.id}
                  className="rounded-xl p-2"
                  style={{
                    background: isDormant
                      ? 'rgba(16, 14, 24, 0.72)'
                      : 'radial-gradient(ellipse at 0% 0%, rgba(255, 77, 148, 0.16), rgba(22, 12, 24, 0.85) 75%)',
                    opacity: isDormant ? 0.76 : 1,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <strong style={{ color: isDormant ? '#C4B5CD' : '#FF4D94' }}>{m.name}</strong>
                    {totals.mode === 'run' ? (
                      isDormant ? (
                        <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-bold text-[#9C95B4]">
                          <Lock className="h-3 w-3 shrink-0" />
                          Waiting for Skill · {m.missingReason ?? targetLabel}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-extrabold text-[#4ADE80]">
                          <Check className="h-3 w-3 shrink-0" />
                          Active Now
                        </span>
                      )
                    ) : (
                      <span className="font-mono-num text-[10px] text-[#C4B5CD]">
                        {targetLabel}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[#D6CEEA]">{m.description}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Drafted Run Synergies */}
      <div className="stone-card p-2.5">
        <div className="mb-1.5 flex items-center gap-1.5 font-display text-xs font-bold text-[#4ADE80]">
          <Layers className="h-3.5 w-3.5" />
          In-Run Upgrades Picked ({totals.pickedSynergies.length})
        </div>
        {totals.pickedSynergies.length === 0 ? (
          <p className="text-[11px] text-[#9B95B0]">
            Every upgrade card you draft on level-ups during a song appears here live.
          </p>
        ) : (
          <div className="space-y-1.5">
            {totals.pickedSynergies.map((syn) => {
              const meta = RARITY_META[syn.rarity];
              return (
                <div
                  key={syn.id}
                  className="iron-grid-cell p-2 text-[11px]"
                  style={{
                    background: `radial-gradient(ellipse at 0% 0%, ${meta.color}16, rgba(14, 12, 24, 0.92) 72%)`,
                  }}
                >
                  <div className="flex justify-between font-bold">
                    <span style={{ color: meta.color }}>
                      [{meta.emblem}] {syn.title}
                    </span>
                    <span className="font-mono-num text-[#4ADE80]">
                      {syn.count > 1 ? `×${syn.count}` : syn.category}
                    </span>
                  </div>
                  <p className="text-[#D6CEEA]">{syn.description}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const renderEffectsGuide = () => (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto pr-0.5">
      <div className="stone-card p-3.5">
        <div className="flex items-center gap-2 font-display text-xs font-bold text-[#C084FC]">
          <Swords className="h-4 w-4" />
          1. Core Skills & Upgrades
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#D6CEEA]">
          Your hero attacks automatically with your drafted Core Skills. You start every run with 1 starter skill and can learn up to <strong className="text-white">4 skills per run</strong> at milestone levels (Lv 3, 5, 7, 9). Level-up upgrades only ever roll for skills you already own in that run.
        </p>
      </div>
      <div className="stone-card p-3.5">
        <div className="flex items-center gap-2 font-display text-xs font-bold text-[#F59E0B]">
          <Zap className="h-4 w-4" />
          2. Active Boost (Manual Cast)
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#D6CEEA]">
          Your Active Boost is the big manual power you trigger with <strong className="text-white">Space</strong> or the bottom-right button when your MP bar fills. Swap your equipped boost above before launching a song.
        </p>
      </div>
      <div className="stone-card p-3.5">
        <div className="flex items-center gap-2 font-display text-xs font-bold text-[#FBBF24]">
          <Sparkles className="h-4 w-4" />
          3. Constellation Keystones
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#D6CEEA]">
          Keystones unlocked in the <strong className="text-white">Stars</strong> tab are permanent build rules. Some apply immediately to every run, while skill-specific Keystones show <strong className="text-[#9C95B4]">Waiting for Skill</strong> until you draft that skill mid-run — then they switch to <strong className="text-[#4ADE80]">Active Now</strong> automatically.
        </p>
      </div>
      <div className="stone-card p-3.5">
        <div className="flex items-center gap-2 font-display text-xs font-bold text-[#38BDF8]">
          <Shield className="h-4 w-4" />
          4. Satchel Relics & Mythic Powers
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#D6CEEA]">
          Equipped Relics boost your base stats immediately. Placing matching Relics side-by-side creates glowing Adjacency Combos. If a Relic grants <strong className="text-[#38BDF8]">+1 Relic Lv</strong> to a skill, that bonus kicks in as soon as you draft that skill during your run.
        </p>
      </div>
    </div>
  );

  if (section === 'character') {
    return renderCharacter();
  }

  if (section === 'effects') {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setEffectsSub('skills')}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                effectsSub === 'skills'
                  ? 'gothic-ribbon-tab-active text-white'
                  : 'gothic-ribbon-tab text-[#9C95B4]'
              }`}
            >
              Core Skills ({totals.skills.length})
            </button>
            <button
              type="button"
              onClick={() => setEffectsSub('keystones')}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                effectsSub === 'keystones'
                  ? 'gothic-ribbon-tab-active text-white'
                  : 'gothic-ribbon-tab text-[#9C95B4]'
              }`}
            >
              Active Passives (
              {totals.mode === 'run'
                ? `${activeKeystoneCount}/${keystoneStatuses.length}`
                : keystoneStatuses.length}
              )
            </button>
            <button
              type="button"
              onClick={() => setEffectsSub('guide')}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                effectsSub === 'guide'
                  ? 'gothic-ribbon-tab-active text-white'
                  : 'gothic-ribbon-tab text-[#9C95B4]'
              }`}
            >
              How It Works
            </button>
          </div>
          <span className="font-mono-num text-[11px] text-[#C084FC]">
            Up to {MAX_ACTIVE_SKILLS} Skills / Run
          </span>
        </div>
        {effectsSub === 'skills'
          ? renderSkillsGrid()
          : effectsSub === 'keystones'
            ? renderKeystonesAndSynergies()
            : renderEffectsGuide()}
      </div>
    );
  }

  // Mid-Run Modal (`section === 'all'`): Zero-scroll 3-tab view
  const modalBody = (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-white/10 pb-2">
        {(
          [
            { id: 'skills', label: `Skills (${activeSkillsCount}/${MAX_ACTIVE_SKILLS})`, icon: Swords },
            { id: 'stats', label: 'Attributes', icon: Shield },
            { id: 'synergies', label: `Synergies (${totalSynergyPicks})`, icon: Layers },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = modalTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setModalTab(t.id)}
              className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-display font-bold cursor-pointer ${
                active
                  ? 'gothic-ribbon-tab-active text-white'
                  : 'gothic-ribbon-tab text-[#9C95B4]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {modalTab === 'stats' && renderCharacter()}
      {modalTab === 'skills' && renderSkillsGrid()}
      {modalTab === 'synergies' && renderKeystonesAndSynergies()}
    </div>
  );

  if (!isModal) return modalBody;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/90 p-0">
      <GothicFiligreeFrame
        title="Character & Active Effects"
        subtitle={`LV ${totals.level} · Loop ${totals.loopNumber} · ${activeSkillsCount}/${MAX_ACTIVE_SKILLS} Skills`}
        shapeVariant="crest"
        fullViewport
        onClose={onClose}
        closeLabel="Resume"
        maxWidthClass="max-w-5xl"
      >
        {modalBody}
      </GothicFiligreeFrame>
    </div>
  );
};
