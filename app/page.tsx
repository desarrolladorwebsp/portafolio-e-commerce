"use client";
import { useState, useEffect } from "react";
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
  useEffect(() => {
    useShop.persist.rehydrate();
    const update = () =>
      atTop(
        document.getElementById("tienda")!.getBoundingClientRect().top >
          window.innerHeight * 0.48,
      );
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, []);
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
