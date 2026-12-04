import React, { useState } from 'react';
import { LILBOT_WAKEUP_BEATS } from '../data/story';

interface LilbotWakeupModalProps {
  lilbotPortraitUrl: string | null;
  onComplete: () => void;
}

export const LilbotWakeupModal: React.FC<LilbotWakeupModalProps> = ({
  lilbotPortraitUrl,
  onComplete,
}) => {
  const [idx, setIdx] = useState(0);
  const beat = LILBOT_WAKEUP_BEATS[idx] ?? LILBOT_WAKEUP_BEATS[0];
  const isLast = idx >= LILBOT_WAKEUP_BEATS.length - 1;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06040C]/90 p-4">
      <div className="ink-panel w-full max-w-lg rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#09090D] pb-2.5">
          <span className="text-[11px] font-black tracking-[0.18em] text-[#22E5FF]">
            {beat.channelTag}
          </span>
          <span className="rounded border border-[#09090D] bg-[#B347FF] px-2 py-0.5 text-[10px] font-black text-white">
            {idx + 1} / {LILBOT_WAKEUP_BEATS.length}
          </span>
        </div>

        <div className="mt-4 flex items-start gap-4">
          {lilbotPortraitUrl && (
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border-2 border-[#09090D] bg-[#1E1633] p-1 shadow-[3px_3px_0_#09090D]">
              <img
                src={lilbotPortraitUrl}
                alt="Lilbot"
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-black tracking-widest text-[#FDE047]">
              {beat.speaker}
            </div>
            <p className="mt-1.5 text-sm font-semibold leading-relaxed text-[#F4ECFF]">
              {beat.text}
            </p>
          </div>
        </div>

        {beat.unlockBanner && (
          <div className="mt-3 rounded-xl border-2 border-[#09090D] bg-[#14261D] px-3 py-2 text-center text-xs font-black tracking-wider text-[#4ADE80]">
            {beat.unlockBanner}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onComplete}
            className="ink-button rounded-xl bg-[#1F1830] px-4 py-2 text-xs font-black text-[#C4B5FD] cursor-pointer"
          >
            SKIP
          </button>
          <button
            type="button"
            onClick={() => (isLast ? onComplete() : setIdx((i) => i + 1))}
            className="ink-button rounded-xl bg-[#B347FF] px-5 py-2 text-xs font-black tracking-wider text-white cursor-pointer"
          >
            {isLast ? 'ENTER SANCTUARY' : 'NEXT'}
          </button>
        </div>
      </div>
    </div>
  );
};
