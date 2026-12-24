import { useCallback, useEffect, useRef, useState } from "react";
import { chapterAt, clamp, smooth, type Playhead } from "./sequence";

export function useRunway(reduced: boolean, obscured: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const head = useRef<Playhead>({
    progress: 0,
    portrait: false,
    titleY: 0.7,
    freeHeight: 0.55,
    px: 0,
    py: 0,
    active: true,
    updates: new EventTarget(),
  });
  const [chapter, setChapter] = useState(-1);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [nearTop, atStart] = useState(false);
  const skipping = useRef(false);
  const skip = () => {
    skipping.current = true;
  };
  const [paused, pause] = useState(false);
  const enabled = !reduced && !failed;
  const live = enabled && loaded && nearTop;
  const ready = useCallback(() => setLoaded(true), []);
  const fail = useCallback(() => setFailed(true), []);
  // Don't insert a new length of scroll underneath a visitor who skipped straight to the shop.
  useEffect(() => {
    if (!enabled || !loaded || nearTop) return;
    function check() {
      if (
        window.scrollY < 6 ||
        (!skipping.current &&
          window.scrollY < root.current!.offsetHeight * 0.36)
      )
        atStart(true);
    }
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [enabled, loaded, nearTop]);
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
  useEffect(() => {
    const el = track.current!,
      group = pin.current!,
      stage = root.current!,
      frame = head.current;
    const header = document.querySelector("header")!;
    let travel = 0,
      top = 0;
    function update() {
      const t =
        travel > 0 ? clamp((top - el.getBoundingClientRect().top) / travel) : 0;
      if (t === frame.progress) return;
      const old = chapterAt(frame.progress);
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
      stage.style.setProperty(
        "--photo-height",
        caption.offsetTop + heading.offsetHeight * 0.88 + "px",
      );
      if (frame.active) frame.updates.dispatchEvent(new Event("draw"));
      travel = live ? el.offsetHeight - group.offsetHeight : 0;
      top = header.offsetHeight;
      update();
    }
    const resize = new ResizeObserver(measure);
    for (const node of [header, el, group, caption]) resize.observe(node);
    measure();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [live]);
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
    chapter: live ? chapter : -1,
    paused,
    pause,
    ready,
    fail,
    offset,
    skip,
  };
}
