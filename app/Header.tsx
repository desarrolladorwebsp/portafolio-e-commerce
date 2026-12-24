import { useEffect, useRef, useState } from "react";
import { Heart, Search, ShoppingBag, Menu, ChevronDown } from "lucide-react";
import Image from "next/image";
import { categories, type Filter } from "./data";
export type Panel =
  | "studio"
  | "menu"
  | "search"
  | "saved"
  | "bag"
  | "detail"
  | "checkout"
  | "done";
export function Header({
  go,
  panel,
  count,
  likes,
  active,
}: {
  go: (v: Filter | "Inicio") => void;
  panel: (v: Panel) => void;
  count: number;
  likes: number;
  active: Filter | "Inicio";
}) {
  const [drop, setDrop] = useState(false);
  const head = useRef<HTMLElement>(null);
  useEffect(() => {
    function close(e: Event) {
      if (!head.current?.contains(e.target as Node)) setDrop(false);
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") setDrop(false);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  function visit(v: Filter | "Inicio") {
    setDrop(false);
    go(v);
  }
  function show(v: Panel) {
    setDrop(false);
    panel(v);
  }
  return (
    <header ref={head}>
      <div className="flex items-center">
        <button
          className="hamburger icon"
          aria-label="Menú"
          onClick={() => show("menu")}
        >
          <Menu />
        </button>
        <button
          className="logo"
          onClick={() => visit("Inicio")}
          aria-label="VYRA, inicio"
        >
          <Image
            priority
            width={191}
            height={46}
            src="/images/vyra.png"
            alt="VYRA"
          />
        </button>
      </div>
      <nav>
        <button
          className={active === "Inicio" ? "current" : ""}
          onClick={() => visit("Inicio")}
        >
          Inicio
        </button>
        <div className="relative">
          <button
            className={
              active !== "Inicio" &&
              active !== "Ofertas" &&
              active !== "Novedades"
                ? "current"
                : ""
            }
            aria-expanded={drop}
            onClick={() => setDrop(!drop)}
          >
            Categorías <ChevronDown size={17} />
          </button>
          {drop && (
            <div className="dropdown">
              {(["Todos", ...categories] as const).map((c) => (
                <button key={c} onClick={() => visit(c)}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        {(["Novedades", "Ofertas"] as const).map((f) => (
          <button
            key={f}
            className={active === f ? "current" : ""}
            onClick={() => visit(f)}
          >
            {f}
          </button>
        ))}
      </nav>
      <div className="actions flex">
        <button
          className="icon"
          aria-label="Buscar"
          onClick={() => show("search")}
        >
          <Search />
        </button>
        <button
          className="icon"
          aria-label={"Favoritos, " + likes}
          onClick={() => show("saved")}
        >
          <Heart />
          <small>{likes}</small>
        </button>
        <button
          className="icon"
          aria-label={"Bolsa, " + count}
          onClick={() => show("bag")}
        >
          <ShoppingBag />
          <small>{count}</small>
        </button>
      </div>
    </header>
  );
}
