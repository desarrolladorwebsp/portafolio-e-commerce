import { useRef, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { usePageTurns } from "./usePageTurns";
import { useRunway } from "./useRunway";
import { orderFor, stops } from "./sequence";
import {
  ChevronsDown,
  Pause,
  Play,
  Box,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import Image from "next/image";
import gsap from "gsap";
import { useQuiet } from "./motion";
import { motion, AnimatePresence } from "motion/react";
import { categories, campaigns, product, money, type Filter } from "./data";

const Flight = dynamic(() => import("./Flight"), { ssr: false });
type Props = {
  obscured: boolean;
  scrollTo: (target: number) => void;
  studio: (id: number) => void;
  go: (filter: Filter) => void;
  open: (id: number) => void;
};
export function Campaign({ go, open, studio, obscured, scrollTo }: Props) {
  const [index, set] = useState(0);

  const [direction, setDirection] = useState(0);
  const touch = useRef<[number, number] | null>(null);
  const slide = campaigns[index],
    item = product(slide.id);
  const reduced = useQuiet();
  const {
    root,
    track,
    pin,
    head,
    enabled,
    live,
    chapter,
    paused,
    pause,
    ready,
    fail,
    offset,
    skip,
  } = useRunway(reduced, obscured);
  usePageTurns(live, obscured, track, pin, scrollTo);
  const shop = (filter: Filter) => {
    skip();
    go(filter);
  };
  const focused = chapter >= 0;
  const order = orderFor(index);
  const feature = product(order[Math.max(chapter, 0)]);
  const [kind, title] = feature.name.split(" ");
  const seek = (i: number) => scrollTo(offset(i < 0 ? 0 : stops[i]));
  const move = (d: number) => {
    if (!d) return;
    if (focused) {
      if (chapter + d >= stops.length) go("Todos");
      else seek(chapter + d);
      return;
    }
    setDirection(Math.sign(d));
    set((i) => (i + d + campaigns.length) % campaigns.length);
  };
  useEffect(() => {
    const el = root.current!;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const x = gsap.quickTo(el, "--px", { duration: 0.8, ease: "power3.out" });
      const y = gsap.quickTo(el, "--py", { duration: 0.8, ease: "power3.out" });
      function aim(e: PointerEvent) {
        if (e.pointerType === "touch") return;
        const r = el.getBoundingClientRect();
        head.current.px = e.clientX / r.width - 0.5;
        head.current.py = (e.clientY - r.top) / r.height - 0.5;
        x(e.clientX / r.width - 0.5);
        y((e.clientY - r.top) / r.height - 0.5);
      }
      function reset() {
        head.current.px = head.current.py = 0;
        x(0);
        y(0);
      }
      const observer = new IntersectionObserver(([entry]) => {
        el.classList.toggle("away", !entry.isIntersecting);
      });
      observer.observe(el);
      function scroll() {
        const r = el.getBoundingClientRect();
        if (r.bottom >= -50)
          el.style.setProperty(
            "--scroll",
            String(Math.max(0, -r.top / r.height)),
          );
      }
      el.addEventListener("pointermove", aim);
      el.addEventListener("pointerleave", reset);
      window.addEventListener("scroll", scroll, { passive: true });
      scroll();
      return () => {
        observer.disconnect();
        el.classList.remove("away");
        el.removeEventListener("pointermove", aim);
        el.removeEventListener("pointerleave", reset);
        window.removeEventListener("scroll", scroll);
        el.style.removeProperty("--scroll");
      };
    });
    return () => mm.revert();
  }, [head, root]);
  return (
    <>
      <div
        ref={track}
        className="runway"
        data-live={live}
        data-chapter={chapter}
      >
        <div className="pinned" ref={pin}>
          <section
            ref={root}
            aria-label="Campañas"
            aria-roledescription="carrusel"
            data-index={index}
            className="campaign"
            onTouchStart={(e) => {
              touch.current =
                e.touches.length !== 1
                  ? null
                  : [e.touches[0].clientX, e.touches[0].clientY];
            }}
            onTouchCancel={() => {
              touch.current = null;
            }}
            onTouchEnd={(e) => {
              if (!touch.current) return;
              const [x, y] = touch.current,
                dx = e.changedTouches[0].clientX - x,
                dy = e.changedTouches[0].clientY - y;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5)
                move(dx > 0 ? -1 : 1);
              touch.current = null;
            }}
          >
            {live && <div className="flightBackdrop" aria-hidden />}
            <div className="stage" inert={focused}>
              <AnimatePresence initial={false}>
                <motion.div
                  key={slide.image}
                  className="absolute inset-0"
                  initial={{
                    opacity: 0,
                    scale: reduced ? 1 : 1.16,
                    x: reduced ? 0 : direction * 46,
                    rotate: reduced ? 0 : direction * 2,
                  }}
                  animate={{ opacity: 1, scale: 1, x: 0, rotate: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: reduced ? 0 : 0.76,
                    ease: [0.17, 0.8, 0.24, 1],
                  }}
                >
                  <picture className="absolute inset-0">
                    <source
                      media="(max-width: 600px)"
                      srcSet={"/images/" + slide.image + "-sm.webp"}
                    />
                    <Image
                      alt=""
                      src={"/images/" + slide.image + ".webp"}
                      fill
                      fetchPriority="high"
                      loading="eager"
                    />
                  </picture>
                </motion.div>
              </AnimatePresence>
              {index === 0 && <div className="lensGlint" aria-hidden />}
              <div className="dust" aria-hidden>
                {Array.from({ length: 54 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      left:
                        (i % 2 ? 7 + ((i * 17) % 22) : 79 + ((i * 23) % 21)) +
                        "%",
                      top: ((i * 37) % 95) + "%",
                      animationDelay: -i * 0.37 + "s",
                      animationDuration: 4 + (i % 6) + "s",
                      background: i % 3 ? "#fc3899" : "#ffab12",
                      width: (i % 4) + 1,
                    }}
                  />
                ))}
              </div>
              <button
                key={slide.id}
                className="hotspot"
                onClick={() => open(item.id)}
                aria-label={"Ver " + item.name}
              >
                <span className="point" />
                <span className="leader" />
                <span className="tag">
                  <b>{item.name}</b>
                  <ArrowUpRight size={21} />
                  <span>{money(item.price)}</span>
                </span>
              </button>
            </div>
            {enabled && (
              <div aria-hidden className="flightCanvas">
                <Flight {...{ head, index, paused, ready, fail }} />
              </div>
            )}
            <div className="caption" inert={focused}>
              <motion.div
                key={index}
                aria-live="polite"
                initial={!direction || reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.4 }}
              >
                <h1 key={index}>
                  <span>
                    {slide.title}
                    <svg aria-hidden viewBox="0 0 64 78">
                      <path
                        d="M4 43 41 4M17 57 60 36M22 72 56 74"
                        stroke="#ffec00"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>{" "}
                  <strong>{slide.accent}</strong>
                </h1>
                <p>{slide.text}</p>
                <div className="campaignActions">
                  <button className="cta" onClick={() => shop(slide.filter)}>
                    {slide.action}
                    <ArrowRight />
                  </button>
                  <button
                    className="enterStudio"
                    onClick={() => studio(item.id === 1 ? 1 : 3)}
                  >
                    <Box />
                    Estudio 3D
                  </button>
                </div>
              </motion.div>
              <div className="pager flex items-center">
                <button aria-label="Campaña anterior" onClick={() => move(-1)}>
                  <ArrowLeft />
                </button>
                <button aria-label="Campaña siguiente" onClick={() => move(1)}>
                  <ArrowRight />
                </button>
                <span>0{index + 1}</span>
                {campaigns.map((c, i) => (
                  <button
                    key={c.image}
                    className="dash"
                    aria-label={"Campaña " + (i + 1)}
                    aria-current={index === i}
                    onClick={() => move(i - index)}
                  />
                ))}
                <span>03</span>
              </div>
            </div>
            {focused && (
              <div className="spotlight">
                <div className="spec" key={feature.id}>
                  <h2 aria-label={feature.name}>
                    {kind} <strong>{title}.</strong>
                  </h2>
                  <p>{money(feature.price)}</p>
                </div>
                <div className="campaignActions">
                  <button className="cta" onClick={() => open(feature.id)}>
                    Ver producto <ArrowUpRight />
                  </button>
                  <button className="enterStudio" onClick={() => go("Todos")}>
                    Ver tienda <ArrowRight />
                  </button>
                </div>
                <div className="pager flex items-center">
                  <button
                    aria-label={
                      chapter === 0 ? "Volver a portada" : "Producto anterior"
                    }
                    onClick={() => move(-1)}
                  >
                    <ArrowLeft />
                  </button>
                  <button
                    aria-label={
                      chapter === 2 ? "Ir al catálogo" : "Producto siguiente"
                    }
                    onClick={() => move(1)}
                  >
                    <ArrowRight />
                  </button>
                  <span>0{chapter + 1}</span>
                  {order.map((id, i) => (
                    <button
                      className="dash"
                      key={id}
                      aria-label={"Mostrar " + product(id).name}
                      aria-current={chapter === i}
                      onClick={() => seek(i)}
                    />
                  ))}
                  <span>03</span>
                </div>
              </div>
            )}
            {live && (
              <div className="flightTools">
                <button
                  aria-label={
                    paused ? "Reanudar animación" : "Pausar animación"
                  }
                  onClick={() => pause(!paused)}
                >
                  {paused ? <Play size={18} /> : <Pause size={18} />}
                </button>
                <button
                  aria-label={
                    focused
                      ? "Continuar hacia abajo"
                      : "Descubrir productos en 3D"
                  }
                  onClick={() =>
                    chapter === 2
                      ? scrollTo(offset(1) + pin.current!.offsetHeight)
                      : seek(chapter + 1)
                  }
                >
                  <ChevronsDown />
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
      <section className="tiles" aria-label="Categorías">
        {categories.map((c, i) => (
          <motion.button
            key={c}
            onClick={() => shop(c)}

            onPointerMove={(e) => {
              if (reduced || e.pointerType === "touch") return;
              const t = e.currentTarget,
                r = t.getBoundingClientRect();
              gsap.to(t, {
                rotateY: 12 * ((e.clientX - r.left) / r.width - 0.5),
                rotateX: -12 * ((e.clientY - r.top) / r.height - 0.5),
                duration: 0.35,
                transformPerspective: 700,
                overwrite: "auto",
              });
            }}
            onPointerLeave={(e) =>
              !reduced &&
              gsap.to(e.currentTarget, {
                rotateX: 0,
                rotateY: 0,
                duration: 0.5,
                overwrite: "auto",
              })
            }
          >
            <Image
              src={"/images/tiles" + i + ".webp"}
              alt=""
              width={764}
              height={508}
            />
            <span>{c}</span>
            <ArrowUpRight />
          </motion.button>
        ))}
      </section>
    </>
  );
}
