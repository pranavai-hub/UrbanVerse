import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import {
  subscribeColorGradeState,
  toggleColorGradeCompareOverlay,
  updateColorGradeCompare,
  type ColorGradeBridgeState,
} from '../../game/weather/colorGradeBridge';

export const ColorGradeCompareOverlay: React.FC = () => {
  const [state, setState] = useState<ColorGradeBridgeState>({
    compareActive: false,
    split: 0.5,
    enabled: true,
    lutIntensity: 0.6,
    stats: null,
  });
  const draggingRef = useRef(false);

  useEffect(() => {
    return subscribeColorGradeState(setState);
  }, []);

  const setSplitFromClientX = useCallback((clientX: number) => {
    const w = Math.max(1, window.innerWidth);
    const next = Math.max(0, Math.min(1, clientX / w));
    updateColorGradeCompare({ split: next });
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Allow clicks on buttons/inputs inside bottom bar without starting screen drag
      if (e.target instanceof HTMLElement && e.target.closest('button, input')) return;
      draggingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setSplitFromClientX(e.clientX);
    },
    [setSplitFromClientX]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      setSplitFromClientX(e.clientX);
    },
    [setSplitFromClientX]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  }, []);

  if (!state.compareActive) return null;

  const pct = Math.round(state.split * 100);
  const lutPct = Math.round(state.lutIntensity * 100);

  return (
    <div
      data-testid="color-grade-compare-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="fixed inset-0 z-[72] select-none touch-none cursor-ew-resize"
    >
      {/* Side Badges */}
      <div className="pointer-events-none absolute top-16 left-3 sm:left-5 rounded-lg border border-white/20 bg-slate-950/75 backdrop-blur-md px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-slate-200 shadow-lg">
        Before<span className="hidden sm:inline"> · OutputPass</span>
      </div>
      <div className="pointer-events-none absolute top-16 right-3 sm:right-5 rounded-lg border border-amber-400/40 bg-slate-950/75 backdrop-blur-md px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-amber-200 shadow-lg">
        After · {lutPct}%<span className="hidden sm:inline"> LUT + Grain</span>
      </div>

      {/* Draggable Center Grab Handle */}
      <div
        className="pointer-events-none absolute inset-y-0 w-px bg-white/75 shadow-[0_0_8px_rgba(255,255,255,0.65)]"
        style={{ left: `${state.split * 100}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full border border-white/80 bg-slate-950/80 backdrop-blur-md shadow-xl flex items-center justify-center text-white">
          <SlidersHorizontal className="w-4 h-4" />
        </div>
      </div>

      {/* Bottom Compact Control Strip */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[min(92vw,440px)] rounded-xl border border-white/15 bg-slate-950/85 backdrop-blur-md px-3.5 py-2.5 shadow-2xl cursor-default">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
          <span className="font-display font-semibold tracking-wide">
            Colour Grade Compare
          </span>
          <span className="font-mono-tabular text-amber-200 text-[11px]">
            {pct}% split
          </span>
          <button
            type="button"
            data-testid="color-grade-compare-close-btn"
            aria-label="Close Colour Grade Compare"
            onClick={() => toggleColorGradeCompareOverlay()}
            className="w-6 h-6 rounded-md bg-white/10 hover:bg-rose-500/35 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={pct}
          data-testid="color-grade-split-slider"
          aria-label="Before and after colour grade split position"
          onChange={(e) => updateColorGradeCompare({ split: Number(e.target.value) / 100 })}
          className="mt-2 w-full accent-amber-400 cursor-pointer"
        />

        <div className="mt-1.5 flex items-center justify-between gap-1.5 text-[11px]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateColorGradeCompare({ split: 1 })}
              className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
            >
              Before
            </button>
            <button
              type="button"
              onClick={() => updateColorGradeCompare({ split: 0.5 })}
              className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
            >
              50/50
            </button>
            <button
              type="button"
              onClick={() => updateColorGradeCompare({ split: 0 })}
              className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-amber-200 cursor-pointer"
            >
              After
            </button>
          </div>
          <span className="text-slate-400 font-mono-tabular">
            Drag or press G
          </span>
        </div>
      </div>
    </div>
  );
};
