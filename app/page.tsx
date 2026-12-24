"use client";
import { useState, useEffect, useRef } from "react";
import Lenis from "lenis";
import { MotionConfig } from "motion/react";
import { ArrowUp } from "lucide-react";
import { Header, type Panel } from "./Header";
import { Campaign } from "./Campaign";
import { Catalog } from "./Catalog";
import { Drawer } from "./Drawer";
import { useShop } from "./store";
import type { Filter } from "./data";
export default function Home() {
  const [filter, setFilter] = useState<Filter>("Todos");
  const [panel, show] = useState<Panel>();
  const [id, select] = useState(3);
  const [top, atTop] = useState(true);
  const { bag, saved } = useShop();
  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    useShop.persist.rehydrate();
    const media = matchMedia(
      "(prefers-reduced-motion: no-preference) and (pointer:fine)",
    );
    const configure = () => {
      lenis.current?.destroy();
      lenis.current = media.matches
        ? new Lenis({
            autoRaf: true,
            lerp: 0.13,
            // Native touch events must not cancel an in-flight page turn on hybrid devices.
            virtualScroll: ({ event }) =>
              !event.defaultPrevented && !event.type.startsWith("touch"),
          })
        : null;
    };
    const update = () =>
      atTop(
        document.getElementById("tienda")!.getBoundingClientRect().top >
          window.innerHeight * 0.48,
      );
    configure();
    update();
    media.addEventListener("change", configure);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      lenis.current?.destroy();
      media.removeEventListener("change", configure);
      window.removeEventListener("scroll", update);
    };
  }, []);
  useEffect(() => {
    if (panel) lenis.current?.stop();
    else lenis.current?.start();
  }, [panel]);
  function go(f: Filter | "Inicio") {
    show(undefined);
    if (f !== "Inicio") setFilter(f);
    requestAnimationFrame(() => {
      const target =
        f === "Inicio"
          ? 0
          : document.getElementById("tienda")!.getBoundingClientRect().top +
            window.scrollY -
            document.querySelector("header")!.offsetHeight;
      scrollTo(target);
    });
  }
  function scrollTo(target: number) {
    if (lenis.current) {
      lenis.current.resize();
      lenis.current.scrollTo(target, {
        duration: 0.76,
        easing: (t) => t * t * (3 - 2 * t),
        force: true,
      });
    } else
      window.scrollTo({
        top: target,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  function studio(i: number) {
    select(i);
    show("studio");
  }
  function open(i: number) {
    select(i);
    show("detail");
  }
  return (
    <MotionConfig reducedMotion="user">
      <Header
        go={go}
        panel={show}
        count={bag.reduce((n, l) => n + l.qty, 0)}
        likes={saved.length}
        active={top ? "Inicio" : filter}
      />
      <main>
        <Campaign
          scrollTo={scrollTo}
          obscured={!!panel}
          go={go}
          open={open}
          studio={studio}
        />
        <Catalog filter={filter} go={go} open={open} studio={studio} />
      </main>
      <footer>
        <span>VYRA · Tienda de demostración · Precios en CLP</span>
        <button onClick={() => go("Inicio")}>
          Volver arriba <ArrowUp size={17} />
        </button>
      </footer>
      {panel && (
        <Drawer
          panel={panel}
          show={show}
          go={go}
          open={open}
          id={id}
          close={() => show(undefined)}
        />
      )}
    </MotionConfig>
  );
}
