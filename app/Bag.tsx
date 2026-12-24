import { useState } from "react";
import { Minus, Plus, X, ArrowRight, Check, ArrowLeft } from "lucide-react";
import Image from "next/image";
import { product, money, photo } from "./data";
import { total, useShop } from "./store";
import type { Panel } from "./Header";
type Props = { show: (panel: Panel) => void; shop: () => void };
export function Bag({ show, shop }: Props) {
  const { bag, change } = useShop();
  if (!bag.length)
    return (
      <div className="empty">
        <p>Tu bolsa está vacía.</p>
        <button className="cta" onClick={shop}>
          Explorar tienda
          <ArrowRight />
        </button>
      </div>
    );
  return (
    <>
      <div className="lines">
        {bag.map(({ id, size, qty }, i) => {
          const p = product(id);
          return (
            <div className="line" key={id + ":" + size}>
              <Image src={photo(p)} width={98} height={98} alt={p.name} />
              <div>
                <h3>{p.name}</h3>
                {size && <small>Talla {size}</small>}
                <b>{money(p.price * qty)}</b>
                <div className="qty">
                  <button
                    aria-label={"Restar " + p.name}
                    disabled={qty === 1}
                    onClick={() => change(i, qty - 1)}
                  >
                    <Minus size={17} />
                  </button>
                  {qty}
                  <button
                    aria-label={"Sumar " + p.name}
                    onClick={() => change(i, qty + 1)}
                  >
                    <Plus size={17} />
                  </button>
                </div>
              </div>
              <button
                className="icon self-start"
                aria-label={"Quitar " + p.name}
                onClick={() => change(i, 0)}
              >
                <X size={20} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="summary">
        <h3>
          Total <span>{money(total(bag))}</span>
        </h3>
        <button className="cta" onClick={() => show("checkout")}>
          Continuar
          <ArrowRight />
        </button>
        <button className="sub" onClick={shop}>
          Seguir comprando
        </button>
      </div>
    </>
  );
}
export function Checkout({ show }: { show: Props["show"] }) {
  const [delivery, setDelivery] = useState(true);
  const bag = useShop((s) => s.bag),
    fee = delivery ? 3990 : 0;
  return (
    <form
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        if (!useShop.getState().bag.length) return;
        useShop.getState().clear();
        show("done");
      }}
    >
      <button type="button" className="back" onClick={() => show("bag")}>
        <ArrowLeft size={18} /> Volver a tu bolsa
      </button>
      <p className="note">
        Compra simulada. Usa datos ficticios. No se enviará información ni se
        hará ningún cobro.
      </p>
      <label>
        Nombre
        <input
          required
          minLength={2}
          pattern=".*\S.*"
          placeholder="Alex Pérez"
        />
      </label>
      <label>
        Correo
        <input type="email" required placeholder="alex@example.com" />
      </label>
      <fieldset>
        <legend>Entrega</legend>
        <label>
          <input
            type="radio"
            name="delivery"
            checked={delivery}
            onChange={() => setDelivery(true)}
          />
          Despacho · $3.990
        </label>
        <label>
          <input
            type="radio"
            name="delivery"
            checked={!delivery}
            onChange={() => setDelivery(false)}
          />
          Retiro gratis
        </label>
      </fieldset>
      {delivery && (
        <>
          <label>
            Dirección
            <input required pattern=".*\S.*" placeholder="Calle y número" />
          </label>
          <label>
            Comuna
            <input required pattern=".*\S.*" placeholder="Santiago" />
          </label>
        </>
      )}
      <div className="summary">
        {bag.map((l) => (
          <div className="flex justify-between" key={l.id + ":" + l.size}>
            <span>
              {l.qty} × {product(l.id).name} {l.size}
            </span>
            {money(l.qty * product(l.id).price)}
          </div>
        ))}
        <div className="flex justify-between">
          <span>Entrega</span>
          {money(fee)}
        </div>
        <h3>
          Total <span>{money(total(bag) + fee)}</span>
        </h3>
        <button className="cta">
          Simular pago <ArrowRight />
        </button>
      </div>
    </form>
  );
}
export function Done({ shop }: { shop: () => void }) {
  return (
    <div className="empty">
      <Check size={54} color="#ff0084" />
      <p>
        Simulación completada. No se generó ningún pedido ni se realizaron
        cobros.
      </p>
      <button className="cta" onClick={shop}>
        Volver a la tienda
        <ArrowRight />
      </button>
    </div>
  );
}
