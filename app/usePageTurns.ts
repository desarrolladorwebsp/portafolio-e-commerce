import { useLayoutEffect, useEffectEvent, useRef, type RefObject } from "react";
import { stops } from "./sequence";

// Measure silence between wheel events, not time spent reading a page.
const WHEEL_GAP_MS = 120;
const WHEEL_TRAVEL_MS = 185;
const FADING_GAP_MS = 520;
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
    let cancelGlide: (() => void) | null = null;
    let wheelDirection = 0;
    let decreasing = false;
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
      wheelDirection = 0;
      decreasing = false;
      accumulated = 0;
      lastWheel = -Infinity;
      lastDistance = 0;
    }
    function interrupt() {
      cancelGlide?.();
      motion = null;
      returningFromStore = false;
      resetWheel();
      clearTimeout(settle);
    }
    // A wheel turn should take the same time on a laptop and a tall display.
    // Start in the event itself and cancel the old target on a new gesture.
    function glideTo(target: number) {
      const start = performance.now();
      const initial = scrollY;
      let frame = 0;
      function stop() {
        cancelAnimationFrame(frame);
        clearTimeout(deadline);
        cancelGlide = null;
      }
      function finish() {
        stop();
        window.scrollTo({ top: target, behavior: "instant" });
        motion = null;
      }
      function draw() {
        if (cancelGlide !== stop) return;
        const progress = (performance.now() - start + 10) / WHEEL_TRAVEL_MS;
        if (progress >= 1) return finish();
        const eased = 1 - (1 - progress) ** 2;
        window.scrollTo({
          top: initial + (target - initial) * eased,
          behavior: "instant",
        });
        frame = requestAnimationFrame(draw);
      }
      // The renderer can be waiting on its first frame when the wheel turns.
      const deadline = window.setTimeout(finish, WHEEL_TRAVEL_MS);
      cancelGlide = stop;
      draw();
    }
    function turn(from: number, to: number, points: number[], wheel = false) {
      cancelGlide?.();
      clearTimeout(settle);
      returningFromStore = false;
      motion =
        from !== to && Math.abs(points[to] - scrollY) > EPS
          ? { from, to }
          : null;
      if (wheel) glideTo(points[to]);
      else navigate(points[to]);
    }
    select.current = (i) => {
      if (!allowed()) return;
      const points = positions();
      resetWheel();
      turn(nearest(points), i, points);
    };
    function step(direction: number, points: number[], wheel = false) {
      const from = motion?.to ?? nearest(points);
      const forward =
        motion && Math.sign(motion.to - motion.from) === direction;
      // Only a distinct wheel gesture can continue an unfinished wheel turn.
      if (forward && !(wheel && cancelGlide)) return;
      const to = motion && !forward ? motion.from : from + direction;
      if (to >= 0 && to <= STORE) turn(from, to, points, wheel);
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
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (y < end - EPS) e.preventDefault();
        return;
      }
      const gap = e.timeStamp - lastWheel;
      const same = wheelDirection === d;
      // Allow ordinary variation in the strength of consecutive notches.
      const fading =
        same && distance < lastDistance * (decreasing ? 0.95 : 0.8);
      // A weakening spin may skip frames while WebGL loads. As soon as a
      // fresh notch arrives after a break, even during a glide, accept it.
      const atStore = Math.abs(y - end) <= EPS;
      // Catch the end of a native upward spin even if it crosses categories
      // while the 3D scene resumes. Never delay free scrolling into the store.
      const crossing = returningFromStore && d < 0;
      const tail =
        fading &&
        (decreasing ? gap < FADING_GAP_MS : (!atStore || crossing) && gap < 290);
      const coasting =
        same && (gap < (crossing ? WHEEL_TRAVEL_MS : WHEEL_GAP_MS) || tail);
      decreasing = fading && coasting;
      lastWheel = e.timeStamp;
      lastDistance = distance;
      if (y > end + EPS) {
        // Only intercept an upward crossing. The rest of the store is native.
        if (returningFromStore && d < 0 && coasting) {
          e.preventDefault();
          return;
        }
        cancelGlide?.();
        returningFromStore = d < 0;
        if (d < 0 && y - distance <= end + EPS) {
          e.preventDefault();
          wheelDirection = d;
          glideTo(end);
        } else resetWheel();
        return;
      }
      returningFromStore = crossing && coasting;
      if (
        d > 0 &&
        (atStore || (cancelGlide && motion?.to === STORE)) &&
        !coasting
      ) {
        if (cancelGlide) {
          interrupt();
          window.scrollTo({ top: end, behavior: "instant" });
        }
        resetWheel();
        return;
      }
      e.preventDefault();
      if (coasting) {
        accumulated = 0;
        return;
      }
      if (gap >= WHEEL_GAP_MS || Math.sign(accumulated) !== d) accumulated = 0;
      const reversing = wheelDirection && !same && gap < 450;
      accumulated += d * distance;
      if (Math.abs(accumulated) < (reversing ? 16 : 2)) return;
      accumulated = 0;
      if (!motion && y <= points[0] + EPS && d < 0) return;
      wheelDirection = d;
      step(d, points, true);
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
      if (cancelGlide || !allowed()) return;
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
      interrupt();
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
