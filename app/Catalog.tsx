import { Box, Plus, Heart } from "lucide-react";
import Image from "next/image";
import {
  studioProducts,
  products,
  photo,
  money,
  categories,
  type Filter,
  type Product,
} from "./data";
import { useShop } from "./store";
export function Like({ item }: { item: Product }) {
  const liked = useShop((s) => s.saved.includes(item.id)),
    like = useShop((s) => s.like);
  return (
    <button
      className="like icon"
      aria-label={"Favorito " + item.name}
      aria-pressed={liked}
      onClick={() => like(item.id)}
    >
      <Heart fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
export function Price({ item }: { item: Product }) {
  return (
    <div className="price">
      {money(item.price)} {item.old && <s>{money(item.old)}</s>}
    </div>
  );
}
export function Catalog({
  filter,
  go,
  open,
  studio,
}: {
  filter: Filter;
  go: (f: Filter) => void;
  studio: (id: number) => void;
  open: (id: number) => void;
}) {
  const items = products.filter(
    (p) =>
      filter === "Todos" ||
      p.category === filter ||
      (filter === "Ofertas" && p.old) ||
      (filter === "Novedades" && p.fresh),
  );
  return (
    <section id="tienda" aria-labelledby="trends">
      <h2 id="trends">
        {filter === "Ofertas" || filter === "Novedades" ? filter : "Tendencias"}
        <svg viewBox="0 0 48 48" aria-hidden>
          <path
            fill="currentColor"
            d="M24 0Q26 22 48 24Q26 26 24 48Q22 26 0 24Q22 22 24 0"
          />
        </svg>
      </h2>
      <div className="filters">
        {(["Todos", ...categories] as const).map((c) => (
          <button
            key={c}
            aria-pressed={filter === c}
            className={filter === c ? "current" : ""}
            onClick={() => go(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="collection" key={filter}>
        {items.map((item) => (
          <article key={item.id}>
            <button
              className="entry"
              aria-label={"Abrir " + item.name}
              onClick={() => open(item.id)}
            >
              <div className="pack">
                <Image src={photo(item)} alt="" width={438} height={439} />
                {item.old && (
                  <b>-{Math.round(100 * (1 - item.price / item.old))}%</b>
                )}
              </div>
              <h3>{item.name}</h3>
              <span>{item.category}</span>
              <Price item={item} />
              <Plus className="plus" />
            </button>
            <Like item={item} />
            {studioProducts.includes(item.id) && (
              <button
                className="badge3d"
                onClick={() => studio(item.id)}
                aria-label={"Explorar en 3D " + item.name}
              >
                <Box size={15} />
                3D
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
