import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { prefersReducedMotion } from "./motion";
import { chapterAt, clamp, smooth, stops, type Playhead } from "./sequence";

export function useRunway(reduced: boolean, obscured: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const head = useRef<Playhead>({
    progress: 0,
    portrait: false,
    titleY: 0.7,
    freeHeight: 0.55,
    textEdge: 0,
    pulseFloor: 0.86,
    px: 0,
    py: 0,
    active: true,
    updates: new EventTarget(),
  });
  const [paged, setPaged] = useState(false);
  const [chapter, setChapter] = useState(-1);
  const currentChapter = useEffectEvent(() => chapter);
  const layout = useRef({ height: 0, travel: 0 });
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const enabled = !reduced && !failed;
  // The HTML product and its navigation are available before the first
  // WebGL frame. Loading the renderer must never change the scroll range.
  const live = enabled && loaded;
  const ready = useCallback(() => setLoaded(true), []);
  const fail = useCallback(() => setFailed(true), []);
  useEffect(() => {
    const frame = head.current,
      stage = root.current!;
    let visible = stage.getBoundingClientRect().bottom > 0;
    function sync() {
      frame.active = visible && !document.hidden && !obscured;
      if (frame.active) frame.updates.dispatchEvent(new Event("draw"));
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(stage);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [obscured]);
  useLayoutEffect(() => {
    // useQuiet returns a conservative server snapshot during hydration.
    // Don't briefly collapse a page whose actual preference permits motion.
    if (reduced && !prefersReducedMotion()) return;
    const el = track.current!,
      group = pin.current!,
      stage = root.current!,
      frame = head.current;
    const header = document.querySelector("header")!;
    let previousHeight = layout.current.height,
      travel = layout.current.travel,
      top = 0;
    function update() {
      // The single still frame keeps its HTML product, actions and focus.
      if (!enabled) {
        frame.progress = 0;
        stage.style.removeProperty("--intro");
        stage.style.removeProperty("--reveal");
        return;
      }
      const t =
        travel > 0 ? clamp((top - el.getBoundingClientRect().top) / travel) : 0;
      if (t === frame.progress && chapterAt(t) === currentChapter()) return;
      const old = currentChapter();
      frame.progress = t;
      const next = chapterAt(t);
      if (old !== next) setChapter(next);
      stage.style.setProperty("--reveal", String(smooth(0, 0.19, t)));
      stage.style.setProperty("--intro", String(1 - smooth(0.042, 0.148, t)));
      if (frame.active) frame.updates.dispatchEvent(new Event("draw"));
    }
    const caption = stage.querySelector<HTMLElement>(".caption")!;
    function measure() {
      const heading = caption.querySelector("h1")!;
      const height = stage.offsetHeight;
      frame.portrait =
        getComputedStyle(stage).getPropertyValue("--stacked").trim() === "1";
      frame.titleY = (caption.offsetTop + heading.offsetHeight * 0.62) / height;
      frame.freeHeight = caption.offsetTop / height;
      stage.style.setProperty("--model-room", caption.offsetTop + "px");
      stage.style.setProperty(
        "--photo-height",
        caption.offsetTop + heading.offsetHeight * 0.88 + "px",
      );
      if (frame.active) frame.updates.dispatchEvent(new Event("draw"));
      top = header.offsetHeight;
      const fits = enabled && group.offsetHeight <= innerHeight - top + 2;
      // Change the sticky position and its spacer together before reading the new geometry.
      // Read before removing the spacer: the browser can clamp scrollY
      // as soon as the document becomes shorter.
      const y = window.scrollY;
      el.toggleAttribute("data-measured", true);
      el.toggleAttribute("data-paged", fits);
      setPaged(fits);
      const nextHeight = el.offsetHeight;
      const nextTravel = fits ? nextHeight - group.offsetHeight : 0;
      if (previousHeight && nextHeight !== previousHeight) {
        let destination = y;
        if (y >= previousHeight - 2) {
          // Preserve the distance into the free-scrolling store.
          destination += nextHeight - previousHeight;
          if (!enabled) setChapter(-1);
        } else if (!travel && fits && currentChapter() >= 0) {
          destination = nextTravel * stops[currentChapter()];
        } else if (travel && y > 2) {
          // Resizing changes the pixel positions, not the selected product.
          const current = chapterAt(y / travel);
          if (!enabled) setChapter(current);
          destination = current < 0 ? 0 : nextTravel * stops[current];
        }
        if (Math.abs(destination - y) > 1)
          window.scrollTo({ top: destination, behavior: "instant" });
      }
      layout.current = { height: nextHeight, travel: nextTravel };
      previousHeight = nextHeight;
      travel = nextTravel;
      update();
    }
    const resize = new ResizeObserver(measure);
    for (const node of [header, el, group, caption]) resize.observe(node);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", update);
    };
  }, [enabled, reduced]);
  // The text and controls can change size independently of the canvas.
  // Communicate their bounds once on layout, never read the DOM per frame.
  useLayoutEffect(() => {
    if (!live) return;
    const stage = root.current!,
      frame = head.current;
    const canvas = stage.querySelector<HTMLElement>(".flightCanvas")!;
    const copy = stage.querySelector<HTMLElement>(".spotlight");
    const pulse = stage.querySelector<HTMLElement>(".pulseTrigger");
    const label = pulse?.querySelector("span");
    function measure() {
      const width = Math.max(1, canvas.offsetWidth);
      const end = copy ? copy.offsetLeft + copy.offsetWidth + 14 : 0;
      frame.textEdge = frame.portrait
        ? 0
        : clamp((end - canvas.offsetLeft) / width);
      frame.pulseFloor =
        pulse && label
          ? (pulse.offsetTop + label.offsetTop - 10) /
            Math.max(1, stage.offsetHeight)
          : 1;
      if (frame.active) frame.updates.dispatchEvent(new Event("draw"));
    }
    const observer = new ResizeObserver(measure);
    for (const node of [canvas, copy, pulse, label])
      if (node) observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, [live, chapter]);
  function offset(t: number) {
    const el = track.current!;
    return (
      window.scrollY +
      el.getBoundingClientRect().top -
      document.querySelector("header")!.offsetHeight +
      t * (el.offsetHeight - pin.current!.offsetHeight)
    );
  }
  return {
    root,
    track,
    pin,
    head,
    enabled,
    live,
    paged: enabled && paged,
    // measure() resolves the chapter before paint. Do not transiently unmount
    // the focused action while paged catches up after a preference change.
    chapter,
    showStill: setChapter,
    ready,
    fail,
    offset,
  };
}
