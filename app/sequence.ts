// Scroll is normalized over the travel of the sticky wrapper, independent of frame rate.
export const stops = [0.245, 0.595, 0.94];
export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export function smooth(low: number, high: number, value: number) {
  const n = clamp((value - low) / (high - low));
  return n * n * (3 - 2 * n);
}
export const chapterAt = (t: number) =>
  t < 0.115 ? -1 : t < 0.425 ? 0 : t < 0.775 ? 1 : 2;
export function orderFor(index: number) {
  return index === 1 ? [1, 3, 5] : [3, 1, 5];
}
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
