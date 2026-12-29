// Scroll is normalized over the travel of the sticky wrapper, independent of frame rate.
export const featured = [1, 5] as const;
export const stops = featured.map((_, i) => (i + 1) / featured.length);
export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export function smooth(low: number, high: number, value: number) {
  const n = clamp((value - low) / (high - low));
  return n * n * (3 - 2 * n);
}
export const chapterAt = (t: number) => Math.round(clamp(t) * stops.length) - 1;
export type Playhead = {
  progress: number;
  portrait: boolean;
  titleY: number;
  freeHeight: number;
  textEdge: number;
  pulseFloor: number;
  px: number;
  py: number;
  active: boolean;
  updates: EventTarget;
};

// Pause at both ends so the assembled product and its parts can be read.
export const bloomSpread = (seconds: number) => {
  const t = seconds % 7.5;
  return smooth(0.5, 2.6, t) * (1 - smooth(4.35, 6.4, t));
};
