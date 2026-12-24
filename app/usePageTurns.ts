import { useEffect, useEffectEvent, type RefObject } from "react";
import { stops } from "./sequence";

// The final destination is the start of the freely scrolling store.
export function usePageTurns(
  live: boolean,
  obscured: boolean,
  track: RefObject<HTMLDivElement | null>,
  pin: RefObject<HTMLDivElement | null>,
  scrollTo: (top: number) => void,
) {
  const navigate = useEffectEvent(scrollTo);
  useEffect(() => {
    if (!live || obscured) return;
    const el = track.current!,
      group = pin.current!,
      header = document.querySelector("header")!;
    let target: number | null = null,
      started = 0,
      lastWheel = 0,
      accumulated = 0,
      direction = 0,
      settle = 0;
    let touch: { x: number; y: number; consumed: boolean } | null = null;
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
    function allowed() {
      return (
        !document.querySelector("dialog[open]") &&
        (window.visualViewport?.scale ?? 1) <= 1.01 &&
        group.offsetHeight <= innerHeight - header.offsetHeight + 3
      );
    }
    function busy() {
      return (
        target !== null &&
        Math.abs(scrollY - target) > 2 &&
        performance.now() - started < 1000
      );
    }
    function destination(d: number, distance = 0) {
      if (!allowed()) return;
      const points = positions();
      const end = points[points.length - 1];
      // A wheel event coming back from the free-scrolling grid may overshoot the entrance.
      if (scrollY > end + 2)
        return d < 0 && scrollY - distance <= end + 2 ? end : undefined;
      if (scrollY < points[0] - 2) return;
      return d > 0
        ? points.find((v) => v > scrollY + 2)
        : points.reverse().find((v) => v < scrollY - 2);
    }
    function turn(y: number) {
      target = y;
      started = performance.now();
      navigate(y);
    }
    function wheel(e: WheelEvent) {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        !e.deltaY ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
      )
        return;
      const now = performance.now(),
        d = Math.sign(e.deltaY);
      const same = d === direction && now - lastWheel < 175;
      if (!same) accumulated = 0;
      direction = d;
      lastWheel = now;
      // Ignore the inertial tail of a trackpad flick, including at the store boundary.
      if ((busy() || (same && accumulated === Infinity)) && allowed()) {
        e.preventDefault();
        return;
      }
      const distance =
        Math.abs(e.deltaY) *
        (e.deltaMode === 0 ? 1 : e.deltaMode === 1 ? 16 : innerHeight);
      const next = destination(d, distance);
      if (next === undefined) return;
      e.preventDefault();
      accumulated += distance;
      if (accumulated >= 7) {
        accumulated = Infinity;
        turn(next);
      }
    }
    function begin(e: TouchEvent) {
      const finger = e.touches[0];
      touch =
        e.touches.length === 1 &&
        allowed() &&
        scrollY <= positions().at(-1)! + 2
          ? { x: finger.clientX, y: finger.clientY, consumed: false }
          : null;
    }
    function move(e: TouchEvent) {
      if (!touch || e.touches.length !== 1 || !e.cancelable) return;
      if (touch.consumed) {
        e.preventDefault();
        return;
      }
      const delta = touch.y - e.touches[0].clientY;
      if (Math.abs(delta) <= Math.abs(touch.x - e.touches[0].clientX)) return;
      const next = destination(Math.sign(delta));
      if (next === undefined) {
        touch = null;
        return;
      }
      e.preventDefault();
      if (Math.abs(delta) < 32) return;
      touch.consumed = true;
      if (!busy()) turn(next);
    }
    function end(e: TouchEvent) {
      if (touch?.consumed && e.cancelable) e.preventDefault();
      touch = null;
    }
    function key(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.isComposing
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
      if (!d) return;
      const next = destination(d);
      if (next === undefined) return;
      e.preventDefault();
      if (!busy() && !e.repeat) turn(next);
    }
    // Finish a partial page after scrollbar dragging or returning from the catalog.
    function onScroll() {
      window.clearTimeout(settle);
      if (target !== null && Math.abs(scrollY - target) < 2) target = null;
      settle = window.setTimeout(() => {
        if (touch || !allowed() || busy()) return;
        const points = positions();
        if (scrollY > points.at(-1)! + 2) return;
        const nearest = points.reduce((a, b) =>
          Math.abs(scrollY - a) < Math.abs(scrollY - b) ? a : b,
        );
        if (Math.abs(nearest - scrollY) > 2) turn(nearest);
      }, 240);
    }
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
    window.addEventListener("resize", onScroll);
    return () => {
      clearTimeout(settle);
      window.removeEventListener("wheel", wheel, true);
      window.removeEventListener("touchstart", begin, true);
      window.removeEventListener("touchmove", move, true);
      window.removeEventListener("touchend", end, true);
      window.removeEventListener("touchcancel", end, true);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [live, obscured, track, pin]);
}
