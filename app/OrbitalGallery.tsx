import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { categories, type Filter } from "./data";
import { useQuiet } from "./motion";

const count = categories.length;
function pose(index: number, turn: number) {
  const angle = ((index - turn) * 2 * Math.PI) / count;
  const x = Math.sin(angle),
    depth = Math.cos(angle);
  return {
    transform: `translate3d(${x * 92}%,${-3 * depth}%,calc(var(--card) * ${(depth - 1) * 1.46})) rotateY(${-x * 35}deg) rotateZ(${-depth * 3}deg)`,
    filter: `brightness(${0.85 + 0.15 * depth})`,
  };
}

export function OrbitalGallery({ shop }: { shop: (c: Filter) => void }) {
  const [turn, setTurn] = useState(0);
  const active = ((turn % count) + count) % count;
  const quiet = useQuiet();
  const stage = useRef<HTMLDivElement>(null);
  const rotation = useRef({ value: 0 });
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const entered = useRef(false);
  useLayoutEffect(() => {
    const el = stage.current!;
    const state = rotation.current;
    const cards = el.querySelectorAll<HTMLButtonElement>(".orbitCard");
    const draw = () =>
      cards.forEach((card, i) =>
        Object.assign(card.style, pose(i, state.value)),
      );
    // useQuiet initially reports true during hydration. Keep the first
    // entrance available until the real preference and visibility are known.
    if (quiet) {
      state.value = turn;
      draw();
      return;
    }
    const animate = () => {
      gsap.to(state, {
        value: turn,
        duration: 0.75,
        ease: "power3.out",
        onUpdate: draw,
        overwrite: true,
      });
    };
    if (entered.current || turn !== 0) {
      entered.current = true;
      animate();
      return () => {
        gsap.killTweensOf(state);
      };
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.34) return;
        observer.disconnect();
        entered.current = true;
        state.value = -0.56;
        animate();
      },
      { threshold: 0.34 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      gsap.killTweensOf(state);
    };
  }, [turn, quiet]);
  return (
    <section
      className="tiles"
      aria-label="Categorías"
      aria-roledescription="carrusel"
      onKeyDown={(e) => {
        if (
          !["ArrowRight", "ArrowLeft"].includes(e.key) ||
          e.altKey ||
          e.metaKey ||
          e.ctrlKey
        )
          return;
        e.preventDefault();
        const direction = e.key === "ArrowRight" ? 1 : -1;
        setTurn((v) => v + direction);
        if (stage.current?.contains(e.target as Node)) {
          const cards =
            stage.current.querySelectorAll<HTMLButtonElement>(".orbitCard");
          cards[(active + direction + count) % count].focus({
            preventScroll: true,
          });
        }
      }}
    >
      <h2>
        Elige tu <strong>estilo.</strong>
      </h2>
      <div
        className="orbit"
        ref={stage}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          dragged.current = false;
        }}
        onPointerMove={(e) => {
          const p = pointer.current;
          if (!p || p.id !== e.pointerId) return;
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
          if (
            !dragged.current &&
            Math.abs(dx) > 12 &&
            Math.abs(dx) > Math.abs(dy) * 1.4
          ) {
            dragged.current = true;
            e.currentTarget.setPointerCapture(p.id);
          }
        }}
        onPointerUp={(e) => {
          const p = pointer.current;
          if (!p || p.id !== e.pointerId) return;
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
          if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            dragged.current = true;
            setTurn((v) => v + (dx < 0 ? 1 : -1));
          }
          pointer.current = null;
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget) pointer.current = null;
        }}
      >
        <div className="orbitRing" aria-hidden />
        <div className="orbitRing lower" aria-hidden />
        {categories.map((cat, i) => {
          const distance = (i - active + count) % count;
          return (
            <button
              key={cat}
              className="orbitCard"
              style={pose(i, 0)}
              data-front={i === active}
              data-right={distance === 1}
              aria-hidden={distance === 2}
              tabIndex={distance === 2 ? -1 : 0}
              onClick={(e) => {
                if (e.detail && dragged.current) return;
                shop(cat);
              }}
            >
              <Image
                src={"/images/tiles" + i + ".webp"}
                width={764}
                height={508}
                alt=""
                draggable={false}
              />
              <span>{cat}</span>
            </button>
          );
        })}
      </div>
      <div className="orbitActions">
        <button
          className="cta"
          onClick={() => shop(categories[active])}
          aria-live="polite"
        >
          Ver {categories[active].toLowerCase()} <ArrowUpRight />
        </button>
        <div className="pager flex items-center">
          <button
            aria-label="Categoría anterior"
            onClick={() => setTurn((v) => v - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            aria-label="Categoría siguiente"
            onClick={() => setTurn((v) => v + 1)}
          >
            <ArrowRight />
          </button>
          <b>0{active + 1}</b>
          {categories.map((cat, i) => (
            <button
              key={cat}
              className="dash"
              aria-label={"Mostrar " + cat}
              aria-current={i === active}
              onClick={() =>
                setTurn((v) => v + ((i - active + count + 1) % count) - 1)
              }
            />
          ))}
          <b>04</b>
        </div>
      </div>
    </section>
  );
}
