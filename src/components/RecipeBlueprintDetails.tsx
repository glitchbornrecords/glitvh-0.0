import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { RARITY_META, RarityTier } from '../data/types';
import { getRecipeBlueprintPreview } from '../data/items';

const PREVIEW_RARITIES: RarityTier[] = ['Rare', 'Epic', 'Legendary', 'Mythic'];

interface RecipeBlueprintDetailsProps {
  itemId: string;
  defaultRarity?: RarityTier;
  characterLevel?: number;
}

export const RecipeBlueprintDetails: React.FC<RecipeBlueprintDetailsProps> = ({
  itemId,
  defaultRarity = 'Epic',
  characterLevel = 1,
}) => {
  const [rarity, setRarity] = useState<RarityTier>(defaultRarity);
  const bp = getRecipeBlueprintPreview(itemId, rarity, 1, characterLevel);

  if (!bp) return null;

  const activeCol = RARITY_META[rarity].color;
  const tagLine = bp.def.tag || 'Relic';

  return (
    <div className="mt-2.5 space-y-2.5 border-t border-white/10 pt-2.5">
      {/* Rarity Preview Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#9C95B4]">
          Grid {bp.cellSpanLabel} · {tagLine} · iLv {bp.previewItemLevel}
        </span>
        <div className="flex items-center gap-1">
          {PREVIEW_RARITIES.map((r) => {
            const active = rarity === r;
            const col = RARITY_META[r].color;
            return (
              <button
                key={r}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setRarity(r);
                }}
                className="min-h-[28px] cursor-pointer rounded-lg px-2 font-mono-num text-[10px] font-bold transition-colors"
                style={{
                  backgroundColor: active ? `${col}24` : 'rgba(14,12,24,0.8)',
                  color: active ? col : '#9C95B4',
                }}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      {/* Guaranteed Base Stats (Tier I -> Tier V Scaling) */}
      <div className="rounded-xl bg-[#0A0814]/85 px-2.5 py-2">
        <div className="mb-1 flex items-center justify-between">
          <span className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
            Guaranteed Base Stats
          </span>
          <span className="font-mono-num text-[10px] text-[#9C95B4]">
            Tier I → Tier V
          </span>
        </div>
        {bp.guaranteedBaseStats.length > 0 ? (
          <div className="space-y-0.5">
            {bp.guaranteedBaseStats.map((st) => {
              const suffix = st.isPercent ? '%' : '';
              return (
                <div
                  key={st.statKey}
                  className="flex items-center justify-between text-[11px]"
                >
                  <span className="text-[#D6CEEA]">{st.label}</span>
                  <span className="font-mono-num font-bold text-[#F4F1FA]">
                    +{st.tier1Value}
                    {suffix}
                    <span className="mx-1 text-[#6C6488]">→</span>
                    <span className="text-[#4ADE80]">
                      +{st.tier5Value}
                      {suffix}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-[11px] text-[#9C95B4]">Pure skill / adjacency relic</div>
        )}

        {bp.guaranteedSkillBonus && (
          <div className="mt-1.5 flex items-center justify-between border-t border-white/8 pt-1.5 text-[11px]">
            <span className="text-[#C084FC]">Guaranteed Skill Bonus</span>
            <span className="font-mono-num font-bold text-[#E9D5FF]">
              +{bp.guaranteedSkillBonus.tier1Level} → +{bp.guaranteedSkillBonus.tier5Level} Lv{' '}
              {bp.guaranteedSkillBonus.label}
            </span>
          </div>
        )}

        {bp.allMagicBonus && (
          <div className="mt-1.5 flex items-center justify-between border-t border-white/8 pt-1.5 text-[11px]">
            <span className="text-[#C084FC]">All Magic Skills</span>
            <span className="font-mono-num font-bold text-[#E9D5FF]">
              +{bp.allMagicBonus.tier1Level} → +{bp.allMagicBonus.tier5Level} Lv All Magic
            </span>
          </div>
        )}

        {bp.adjacencyDesc && (
          <div className="mt-1.5 border-t border-white/8 pt-1.5 text-[11px] text-[#38BDF8]">
            Adjacency · {bp.adjacencyDesc}
          </div>
        )}

        {bp.mythicPower && (
          <div className="mt-1.5 border-t border-white/8 pt-1.5 text-[11px] text-[#FF4D94]">
            <span className="inline-flex items-center gap-1 font-bold">
              <Sparkles className="h-3 w-3" />
              Mythic Power ({bp.mythicPower.name}):
            </span>{' '}
            <span className="text-[#F8D0E4]">{bp.mythicPower.description}</span>
          </div>
        )}
      </div>

      {/* Possible RNG Affix Pool & Roll Bounds */}
      <div className="rounded border border-white/8 bg-[#090714]/80 px-2.5 py-2">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
          <span
            className="font-mono-num text-[10px] font-bold uppercase tracking-wider"
            style={{ color: activeCol }}
          >
            {rarity} RNG Pool · {bp.affixSlotsLabel}
          </span>
          <span className="font-mono-num text-[10px] text-[#C084FC]">
            Skill Roll: {bp.skillAffixChanceLabel} ({bp.skillAffixTargetLabel})
          </span>
        </div>

        {bp.possibleStatAffixes.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-3 gap-y-0.5 sm:grid-cols-2">
            {bp.possibleStatAffixes.map((af) => {
              const suffix = af.isPercent ? '%' : '';
              return (
                <div
                  key={af.statKey}
                  className="flex items-center justify-between text-[11px]"
                >
                  <span className="truncate text-[#C9C1DE]">{af.label}</span>
                  <span className="font-mono-num shrink-0 font-semibold text-[#FDE68A]">
                    +{af.minRoll}–{af.maxRoll}
                    {suffix}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-[11px] text-[#9C95B4]">
            Common drops carry base stats only.
          </div>
        )}
      </div>
    </div>
  );
};
