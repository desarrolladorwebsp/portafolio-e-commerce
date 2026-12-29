import { useLayoutEffect, useEffectEvent, useRef, type RefObject } from "react";
import { stops } from "./sequence";

// A clean break releases the wheel early. Closely spaced, steady notches
// get a slower repeat rate. Continuous motion and fading tails never repeat.
const WHEEL_PAUSE_MS = 350;
const WHEEL_GAP_MS = 160;
const BURST_PAUSE_MS = 800;
const FADING_GAP_MS = 600;
const EPS = 2;
const STORE = stops.length + 1;

export function usePageTurns(
  paged: boolean,
  obscured: boolean,
  track: RefObject<HTMLDivElement | null>,
  pin: RefObject<HTMLDivElement | null>,
  scrollTo: (top: number) => void,
) {
  const navigate = useEffectEvent(scrollTo);
  const select = useRef<((index: number) => void) | null>(null);
  useLayoutEffect(() => {
    if (!paged || obscured) return;
    const el = track.current!,
      group = pin.current!,
      header = document.querySelector("header")!;
    const stage = group.querySelector<HTMLElement>(".campaign")!;
    let motion: { from: number; to: number } | null = null;
    let wheelTurn: { direction: number; at: number } | null = null;
    let lastWheel = -Infinity,
      lastDistance = 0,
      accumulated = 0,
      settle = 0;
    let touch: {
      x: number;
      y: number;
      consumed: boolean;
      node: Node | null;
    } | null = null;
    let returningFromStore = false;

    function touchMode() {
      stage.style.touchAction =
        (window.visualViewport?.scale ?? 1) <= 1.01 ? "pinch-zoom" : "";
    }
    function allowed() {
      return (
        !document.querySelector("dialog[open]") &&
        (window.visualViewport?.scale ?? 1) <= 1.01 &&
        el.hasAttribute("data-paged")
      );
    }
    function positions() {
      const travel = el.offsetHeight - group.offsetHeight;
      const base =
        scrollY + el.getBoundingClientRect().top - header.offsetHeight;
      return [
        base,
        ...stops.map((t) => base + t * travel),
        base + el.offsetHeight,
      ];
    }
    function nearest(points: number[]) {
      return points.reduce(
        (best, y, i) =>
          Math.abs(y - scrollY) < Math.abs(points[best] - scrollY) ? i : best,
        0,
      );
    }
    function resetWheel() {
      wheelTurn = null;
      accumulated = 0;
      lastWheel = -Infinity;
      lastDistance = 0;
    }
    function interrupt() {
      motion = null;
      returningFromStore = false;
      resetWheel();
      clearTimeout(settle);
    }
    // Keep one destination across input types. While a page is moving,
    // another forward impulse is consumed. A real reversal goes back to its source.
    function turn(from: number, to: number, points: number[]) {
      clearTimeout(settle);
      returningFromStore = false;
      motion =
        from !== to && Math.abs(points[to] - scrollY) > EPS
          ? { from, to }
          : null;
      navigate(points[to]);
    }
    select.current = (i) => {
      if (!allowed()) return;
      const points = positions();
      resetWheel();
      turn(nearest(points), i, points);
    };
    function step(direction: number, points: number[]) {
      const from = motion?.to ?? nearest(points);
      if (motion && Math.sign(motion.to - motion.from) === direction) return;
      const to = motion?.from ?? from + direction;
      if (to >= 0 && to <= STORE) turn(from, to, points);
    }
    function wheel(e: WheelEvent) {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        !e.deltaY ||
        !allowed()
      )
        return;
      const d = Math.sign(e.deltaY);
      const distance =
        Math.abs(e.deltaY) *
        (e.deltaMode === 0 ? 1 : e.deltaMode === 1 ? 16 : innerHeight);
      const points = positions(),
        end = points[STORE],
        y = scrollY;
      const gap = e.timeStamp - lastWheel;
      const age = wheelTurn ? e.timeStamp - wheelTurn.at : Infinity;
      const same = wheelTurn?.direction === d;
      const inBurst = wheelTurn && same && lastWheel > wheelTurn.at;
      const fading = distance < lastDistance;
      lastWheel = e.timeStamp;
      lastDistance = distance;
      if (y > end + EPS) {
        // Keep normal wheel scrolling in the catalog. Stop only the impulse
        // that would carry it back past the category landing.
        if (returningFromStore && same && d < 0 && gap < WHEEL_PAUSE_MS) {
          e.preventDefault();
          return;
        }
        resetWheel();
        returningFromStore = d < 0;
        if (d < 0 && y - distance <= end + EPS) {
          e.preventDefault();
          navigate(end);
          lastWheel = e.timeStamp;
          lastDistance = distance;
          wheelTurn = { direction: d, at: e.timeStamp };
        }
        return;
      }
      returningFromStore = false;
      const atStore = y >= end - EPS;
      // Loading a 3D scene can stretch a gap inside a decaying spin.
      // Extend the guard only for a weakening train, never a second notch.
      const tail = inBurst && fading && gap < FADING_GAP_MS;
      const repeating = inBurst && age < BURST_PAUSE_MS;
      const coasting =
        same &&
        (gap < WHEEL_GAP_MS ||
          tail ||
          (gap < WHEEL_PAUSE_MS && (distance < 18 || repeating)));
      if (atStore && d > 0 && !coasting) {
        resetWheel();
        return;
      }
      // A horizontal trackpad sweep may still include a large native Y delta.
      // Never leak that component into the pinned sequence.
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (coasting || (same && !atStore && age < WHEEL_PAUSE_MS)) {
        accumulated = 0;
        return;
      }
      if (gap >= WHEEL_GAP_MS || Math.sign(accumulated) !== d) accumulated = 0;
      // A short backspin is not a new gesture. A deliberate reverse stroke
      // can still interrupt a transition immediately.
      const reversing = wheelTurn && !same && (age < 650 || gap < WHEEL_GAP_MS);
      accumulated += d * distance;
      if (Math.abs(accumulated) < (reversing ? 28 : 7)) return;
      accumulated = 0;
      if (!motion && y <= points[0] + EPS && d < 0) return;
      if (motion && Math.sign(motion.to - motion.from) === d) {
        // A new notch may arrive while native smooth scrolling eases through
        // its last few pixels. Continue from the visible view without queuing.
        const remaining = Math.abs(points[motion.to] - y);
        const travel = Math.abs(points[motion.to] - points[motion.from]);
        if (!same || remaining > travel * 0.05) return;
        motion = null;
      }
      wheelTurn = { direction: d, at: e.timeStamp };
      step(d, points);
    }
    function begin(e: TouchEvent) {
      touch = null;
      returningFromStore = false;
      if (e.touches.length !== 1 || !allowed()) return;
      resetWheel();
      returningFromStore = scrollY > positions()[STORE] + EPS;
      if (returningFromStore) return;
      const finger = e.touches[0];
      touch = {
        x: finger.clientX,
        y: finger.clientY,
        consumed: false,
        node: e.target instanceof Node ? e.target : null,
      };
    }
    function move(e: TouchEvent) {
      if (!touch || e.touches.length !== 1 || !allowed()) return;
      if (touch.consumed) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      const delta = touch.y - e.touches[0].clientY;
      if (Math.abs(delta) <= Math.abs(touch.x - e.touches[0].clientX)) return;
      const points = positions();
      if (!motion && delta > 0 && scrollY >= points[STORE] - EPS) {
        touch = null;
        return;
      }
      if (e.cancelable) e.preventDefault();
      if (Math.abs(delta) < 32) return;
      touch.consumed = true;
      step(Math.sign(delta), points);
    }
    function end(e: TouchEvent) {
      const turned = touch?.consumed;
      if (turned && e.cancelable) e.preventDefault();
      touch = null;
      if (turned) onScroll();
    }
    function key(e: KeyboardEvent) {
      returningFromStore = false;
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.isComposing ||
        !allowed()
      )
        return;
      const node = e.target as HTMLElement;
      if (
        node.isContentEditable ||
        node.closest("input,textarea,select,dialog,[role=slider]") ||
        (e.key === " " && node.closest("button,a"))
      )
        return;
      const d =
        e.key === " "
          ? e.shiftKey
            ? -1
            : 1
          : ["ArrowDown", "PageDown"].includes(e.key)
            ? 1
            : ["ArrowUp", "PageUp"].includes(e.key)
              ? -1
              : 0;
      if (!d) {
        if (e.key === "Home" || e.key === "End") interrupt();
        return;
      }
      const points = positions();
      resetWheel();
      if (scrollY > points[STORE] + EPS) {
        returningFromStore = d < 0;
        return;
      }
      if (!motion && d > 0 && scrollY >= points[STORE] - EPS) return;
      e.preventDefault();
      if (!e.repeat) step(d, points);
    }
    function onScroll() {
      clearTimeout(settle);
      if (!allowed()) return;
      const points = positions(),
        end = points[STORE];
      // Native momentum can keep running after touchcancel. Catch a crossing
      // from below, never an explicit jump to the home page.
      if (returningFromStore && scrollY < end - EPS) {
        motion = null;
        window.scrollTo({ top: end, behavior: "instant" });
        return;
      }
      if (motion && Math.abs(scrollY - points[motion.to]) <= EPS) motion = null;
      if (scrollY >= end - EPS) return;
      settle = window.setTimeout(() => {
        if (touch?.node && !touch.node.isConnected) touch = null;
        if (touch || !allowed()) return;
        const points = positions();
        if (scrollY >= points[STORE] - EPS) return;
        const i = nearest(points),
          to = motion?.to ?? i;
        motion = null;
        if (Math.abs(points[to] - scrollY) > EPS) turn(i, to, points);
      }, 240);
    }
    function pointer(e: PointerEvent) {
      if (e.pointerType !== "touch") interrupt();
    }
    // A reload can restore a partial scroll before we receive any events.
    touchMode();
    onScroll();
    window.visualViewport?.addEventListener("resize", touchMode);
    const capture = { capture: true, passive: false };
    window.addEventListener("wheel", wheel, capture);
    window.addEventListener("touchstart", begin, {
      capture: true,
      passive: true,
    });
    window.addEventListener("touchmove", move, capture);
    window.addEventListener("touchend", end, true);
    window.addEventListener("touchcancel", end, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", interrupt);
    window.addEventListener("pointerdown", pointer);
    window.addEventListener("click", interrupt, true);
    return () => {
      select.current = null;
      clearTimeout(settle);
      stage.style.removeProperty("touch-action");
      window.visualViewport?.removeEventListener("resize", touchMode);
      window.removeEventListener("wheel", wheel, true);
      window.removeEventListener("touchstart", begin, true);
      window.removeEventListener("touchmove", move, true);
      window.removeEventListener("touchend", end, true);
      window.removeEventListener("touchcancel", end, true);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", interrupt);
      window.removeEventListener("pointerdown", pointer);
      window.removeEventListener("click", interrupt, true);
    };
  }, [paged, obscured, track, pin]);
  return (index: number) => select.current?.(index);
}
