import { useLayoutEffect, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Studio, { Viewer } from "./Studio";
import { useQuiet } from "./motion";
import {
  X,
  ScanLine,
  ArrowUpRight,
  Box,
  ShoppingBag,
  ArrowLeft,
} from "lucide-react";
import {
  studioProducts,
  products,
  photo,
  product,
  categories,
  money,
  type Filter,
  type Product,
} from "./data";
import { useShop } from "./store";
import { Like, Price } from "./Catalog";
import { Bag, Checkout, Done } from "./Bag";
import type { Panel } from "./Header";
const titles = {
  studio: "Estudio 3D",
  saved: "Favoritos",
  bag: "Tu bolsa",
  menu: "Menú",
  detail: "Producto",
  checkout: "Finalizar compra",
  search: "Buscar",
  done: "¡Listo!",
};
type Props = {
  panel: Panel;
  id: number;
  show: (v: Panel) => void;
  close: () => void;
  go: (v: Filter | "Inicio") => void;
  open: (id: number) => void;
};
function Detail({ item, added }: { item: Product; added: () => void }) {
  const [size, setSize] = useState("");
  const [mode, setMode] = useState<"initial" | "interactive" | "photo">(
    "initial",
  );
  const [replay, repeat] = useState(0);
  const quiet = useQuiet();
  const view = mode === "interactive";
  const scan = item.id === 3 && !quiet && mode !== "photo";
  const [failed, fail] = useState(false);
  const add = useShop((s) => s.add);
  return (
    <>
      <div className="preview" data-scan={scan}>
        {view || scan ? (
          <Viewer
            id={item.id}
            name={item.name}
            spin={view}
            preview={!view}
            scan={scan ? replay : undefined}
            onFailure={() => {
              fail(true);
              setMode("photo");
            }}
          />
        ) : (
          <Image src={photo(item)} alt={item.name} width={438} height={439} />
        )}
        <Like item={item} />
        {scan && (
          <button
            className="rescan icon"
            title="Repetir barrido"
            aria-label="Repetir barrido"
            onClick={() => repeat((n) => n + 1)}
          >
            <ScanLine size={21} />
          </button>
        )}
        {!failed && studioProducts.includes(item.id) && (
          <button
            className="view"
            aria-pressed={view}
            onClick={() => setMode(view ? "photo" : "interactive")}
          >
            <Box size={18} />
            {view ? "Ver foto" : "Ver en 3D"}
          </button>
        )}
      </div>
      {failed && (
        <small role="status">Vista 3D no disponible. Mostrando foto.</small>
      )}
      {view && (
        <small className="text-center mt-2">
          Arrastra o usa las flechas para girar el modelo.
        </small>
      )}
      <div className="info">
        <small>{item.category}</small>
        <h2>{item.name}</h2>
        <Price item={item} />
        <p>{item.info}</p>
      </div>
      {item.sizes && (
        <fieldset>
          <legend>Selecciona tu talla</legend>
          <div className="sizes">
            {item.sizes.map((s) => (
              <button
                aria-pressed={s === size}
                key={s}
                onClick={() => setSize(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <button
        className="cta"
        disabled={!!item.sizes && !size}
        onClick={() => {
          add(item.id, size);
          added();
        }}
      >
        Agregar a la bolsa
        <ShoppingBag />
      </button>
    </>
  );
}
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export function Drawer({ panel, id, show, close, go, open }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState<Panel>();
  const saved = useShop((s) => s.saved);
  useLayoutEffect(() => {
    const el = dialog.current!;
    const opener = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const el = dialog.current!;
    el.scrollTop = 0;
    el.querySelector<HTMLElement>(
      panel === "search" ? "input" : ".dismiss",
    )?.focus({ preventScroll: true });
  }, [panel]);
  const shop = () => go("Todos");
  const options = products.filter((p) =>
    panel === "saved"
      ? saved.includes(p.id)
      : clean(p.name + " " + p.category).includes(clean(query)),
  );
  return (
    <dialog
      className={panel === "studio" ? "studioDialog" : undefined}
      aria-label={titles[panel]}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {panel === "studio" ? (
        <Studio initial={id} close={close} added={() => show("bag")} />
      ) : (
        <div className="sheet">
          <div className="sheetHead">
            {panel === "detail" ? (
              from ? (
                <button className="back" onClick={() => show(from)}>
                  <ArrowLeft size={18} />
                  {titles[from]}
                </button>
              ) : (
                <span />
              )
            ) : (
              <h2>{titles[panel]}</h2>
            )}
            <button
              className="icon dismiss"
              aria-label="Cerrar"
              onClick={close}
            >
              <X />
            </button>
          </div>
          {panel === "menu" && (
            <div className="menu">
              {(
                [
                  "Inicio",
                  "Todos",
                  ...categories,
                  "Novedades",
                  "Ofertas",
                ] as const
              ).map((c) => (
                <button onClick={() => go(c)} key={c}>
                  {c === "Todos" ? "Toda la tienda" : c}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          )}
          {(panel === "search" || panel === "saved") && (
            <>
              {panel === "search" && (
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Busca por producto o categoría"
                  aria-label="Busca por producto o categoría"
                />
              )}
              {options.length === 0 && (
                <div className="empty">
                  <p>
                    {panel === "saved"
                      ? "Guarda tus favoritos tocando el corazón de cada producto."
                      : "No encontramos productos. Prueba con otro nombre."}
                  </p>
                  <button className="cta" onClick={shop}>
                    Ver tienda
                    <ArrowUpRight />
                  </button>
                </div>
              )}
              {options.map((p) => (
                <div key={p.id} className="line">
                  <button
                    onClick={() => {
                      setFrom(panel);
                      open(p.id);
                    }}
                    className="rowProduct"
                  >
                    <Image alt="" src={photo(p)} width={78} height={78} />
                    <span>
                      {p.name}
                      <b>{money(p.price)}</b>
                    </span>
                  </button>
                  <Like item={p} />
                </div>
              ))}
            </>
          )}
          {panel === "detail" && (
            <Detail item={product(id)} added={() => show("bag")} />
          )}
          {panel === "bag" && <Bag show={show} shop={shop} />}
          {panel === "checkout" && <Checkout show={show} />}
          {panel === "done" && <Done shop={shop} />}
        </div>
      )}
    </dialog>
  );
}
