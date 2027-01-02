import { COLOR_GRADE_DEFAULT_SPLIT, type ColorGradeStats } from './colorGradeLutPass';

export interface ColorGradeBridgeState {
  compareActive: boolean;
  split: number;
  enabled: boolean;
  lutIntensity: number;
  stats: ColorGradeStats | null;
}

type Listener = (state: ColorGradeBridgeState) => void;

interface BoundController {
  toggleCompare: () => boolean;
  setCompare: (opts: { active?: boolean; split?: number; enabled?: boolean; lutIntensity?: number }) => ColorGradeStats;
  getStats: () => ColorGradeStats;
}

let bound: BoundController | null = null;
const listeners = new Set<Listener>();

let snapshot: ColorGradeBridgeState = {
  compareActive: false,
  split: COLOR_GRADE_DEFAULT_SPLIT,
  enabled: true,
  lutIntensity: 0.6,
  stats: null,
};

function notify(): void {
  for (const listener of listeners) {
    listener(snapshot);
  }
}

export function bindColorGradeController(controller: BoundController | null): void {
  bound = controller;
  if (controller) {
    const s = controller.getStats();
    snapshot = {
      compareActive: s.compareActive,
      split: s.compareSplit,
      enabled: s.enabled,
      lutIntensity: s.lutIntensity,
      stats: s,
    };
  } else {
    snapshot = {
      ...snapshot,
      compareActive: false,
      stats: null,
    };
  }
  notify();
}

export function subscribeColorGradeState(listener: Listener): () => void {
  listeners.add(listener);
  listener(snapshot);
  return () => {
    listeners.delete(listener);
  };
}

export function toggleColorGradeCompareOverlay(): boolean {
  if (!bound) {
    snapshot = { ...snapshot, compareActive: !snapshot.compareActive };
    notify();
    return snapshot.compareActive;
  }
  const active = bound.toggleCompare();
  const s = bound.getStats();
  snapshot = {
    compareActive: active,
    split: s.compareSplit,
    enabled: s.enabled,
    lutIntensity: s.lutIntensity,
    stats: s,
  };
  notify();
  return active;
}

export function updateColorGradeCompare(opts: {
  active?: boolean;
  split?: number;
  enabled?: boolean;
  lutIntensity?: number;
}): ColorGradeBridgeState {
  if (bound) {
    const s = bound.setCompare(opts);
    snapshot = {
      compareActive: s.compareActive,
      split: s.compareSplit,
      enabled: s.enabled,
      lutIntensity: s.lutIntensity,
      stats: s,
    };
  } else {
    snapshot = {
      ...snapshot,
      compareActive: opts.active ?? snapshot.compareActive,
      split: typeof opts.split === 'number' ? Math.max(0, Math.min(1, opts.split)) : snapshot.split,
      enabled: opts.enabled ?? snapshot.enabled,
      lutIntensity: typeof opts.lutIntensity === 'number' ? Math.max(0, Math.min(1, opts.lutIntensity)) : snapshot.lutIntensity,
    };
  }
  notify();
  return snapshot;
}
