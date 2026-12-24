import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  X,
  ShoppingBag,
  Play,
  Pause,
  Minus,
  Plus,
  RotateCcw,
  Rotate3d,
} from "lucide-react";
import { photo, product, money, studioProducts } from "./data";
import { useShop } from "./store";
import { useQuiet } from "./motion";
export const Viewer = dynamic(() => import("./Viewer"), {
  ssr: false,
  loading: () => (
    <p role="status" className="loading">
      Preparando vista 3D…
    </p>
  ),
});

type Props = { initial: number; close: () => void; added: () => void };
export default function Studio({ initial, close, added }: Props) {
  const [id, choose] = useState(initial);
  const [light, lightUp] = useState(0);
  const [zoom, setZoom] = useState(0);
  const [reset, resetView] = useState(0);
  const [spin, setSpin] = useState(true);
  const [failed, fallback] = useState(false);
  const reduced = useQuiet();
  const add = useShop((s) => s.add);
  const item = product(id);
  const [type, name] = item.name.split(" ");
  function select(i: number) {
    if (i === id) return;
    choose(i);
    setZoom(0);
  }
  return (
    <div className="showroom" data-light={light}>
      <div className="environment" aria-hidden />
      <div className="studioTop">
        <div>
          <Image src="/images/vyra.png" alt="VYRA" width={191} height={46} />
          <span>Estudio 3D</span>
        </div>
        <button className="dismiss round" onClick={close} aria-label="Cerrar">
          <X />
        </button>
      </div>
      <div className="showcase">
        <div className="scene">
          {failed ? (
            <Image
              alt={item.name}
              width={438}
              height={439}
              src={photo(item)}
              className="still"
            />
          ) : (
            <Viewer
              id={id}
              name={item.name}
              studio
              light={light}
              zoom={zoom}
              spin={spin && !reduced}
              reset={reset}
              stop={() => setSpin(false)}
              onFailure={() => fallback(true)}
            />
          )}
        </div>
        <div className="studioInfo">
          <div aria-live="polite" aria-atomic="true" key={id} className="spec">
            <h2 className={id === 3 ? "" : "long"}>
              <span>{type}</span> <strong>{name}</strong>
            </h2>
            <div className="cost">
              {money(item.price)}
              {item.old && <s>{money(item.old)}</s>}
            </div>
          </div>
          <button
            className="cta"
            onClick={() => {
              add(id, "");
              added();
            }}
          >
            <ShoppingBag />
            Agregar a la bolsa
          </button>
        </div>
        <div className="dragHint">
          {failed ? (
            "Vista 3D no disponible. Mostrando foto."
          ) : (
            <>
              <Rotate3d />
              Arrastra para girar
            </>
          )}
        </div>
      </div>
      <div className="studioTools">
        <div className="models" role="group" aria-label="Productos 3D">
          {studioProducts.map((i) => (
            <button
              key={i}
              aria-pressed={i === id}
              aria-label={product(i).name}
              onClick={() => select(i)}
            >
              <Image src={photo(product(i))} alt="" width={140} height={140} />
            </button>
          ))}
        </div>
        {!failed && (
          <>
            <div className="lights" role="group" aria-label="Iluminación">
              <span>Luz</span>
              {["Neón", "Atardecer", "Blanca"].map((v, i) => (
                <button
                  key={i}
                  title={v}
                  aria-label={"Luz " + v.toLowerCase()}
                  aria-pressed={light === i}
                  onClick={() => lightUp(i)}
                >
                  <i />
                </button>
              ))}
            </div>
            <div className="camera" role="group" aria-label="Cámara">
              {!reduced && (
                <button
                  className="round"
                  title={spin ? "Pausar giro" : "Reanudar giro"}
                  aria-label={spin ? "Pausar giro" : "Reanudar giro"}
                  onClick={() => setSpin(!spin)}
                >
                  {spin ? <Pause /> : <Play />}
                </button>
              )}
              <button
                className="round"
                aria-label="Alejar"
                title="Alejar"
                disabled={zoom <= -2}
                onClick={() => setZoom((n) => n - 1)}
              >
                <Minus />
              </button>
              <button
                className="round"
                aria-label="Acercar"
                title="Acercar"
                disabled={zoom >= 3}
                onClick={() => setZoom((n) => n + 1)}
              >
                <Plus />
              </button>
              <button
                className="round"
                aria-label="Restablecer vista"
                title="Restablecer vista"
                onClick={() => {
                  resetView((n) => n + 1);
                  setZoom(0);
                  setSpin(false);
                }}
              >
                <RotateCcw />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
