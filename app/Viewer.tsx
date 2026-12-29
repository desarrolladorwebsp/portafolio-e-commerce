import { Laser } from "./Laser";
import { LightStage, initialSignals } from "./LightStage";
import { Headphones } from "./Headphones";
import { Glasses, Guard, Lifecycle } from "./Models";
import { useRef, useEffect, useLayoutEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Group, MathUtils, PerspectiveCamera } from "three";
import { ProductFrame } from "./framing";
import { useQuiet } from "./motion";
type Rotation = { x: number; y: number; idle: number; moved: boolean };
const lighting = [
  ["#ff18a2", "#367aff"],
  ["#ff4e18", "#ffca63"],
  ["#ffffff", "#e0f3ff"],
];
type Props = {
  id: number;
  name: string;
  studio?: boolean;
  spread?: number;
  scan?: number;
  preview?: boolean;
  spin?: boolean;
  light?: number;
  zoom?: number;
  reset?: number;
  stop?: () => void;
  onFailure?: () => void;
};
const initial = (): Rotation => ({ x: -0.05, y: -0.68, idle: 0, moved: false });
function Turntable({
  id,
  studio,
  zoom,
  tint,
  spread,
  scan,
  quiet,
  advance,
}: {
  id: number;
  studio: boolean;
  zoom: number;
  tint: string;
  spread: number;
  scan?: number;
  quiet: boolean;
  advance: (dt: number) => Rotation;
}) {
  const obj = useRef<Group>(null);
  const viewport = useThree((s) => s.viewport);
  const start = useRef(0);
  const [frame] = useState(() => new ProductFrame());
  const isGlasses = id === 3;
  const bloom = studio && id === 5;
  const separation = useRef(0);
  const signals = useRef(initialSignals());
  const fit = studio
    ? Math.min(
        viewport.width / (isGlasses ? 5.18 : 4.75),
        viewport.height / (isGlasses ? 3.05 : 4.58),
      )
    : Math.min(viewport.width / 5.9, viewport.height / 5.1);
  const invalidateFrame = useThree((s) => s.invalidate);
  // A paused canvas needs a draw after the Fiber tree commits new controls.
  useLayoutEffect(() => {
    invalidateFrame();
  }, [invalidateFrame, zoom, quiet, tint, fit, spread, scan]);
  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const g = obj.current;
    if (!g) return;
    const r = advance(dt);
    start.current =
      quiet || r.moved ? 1 : Math.min(1, start.current + dt * 1.3);
    const intro = (1 - start.current) ** 3;

    signals.current.time = r.idle;
    if (bloom) {
      const goal = start.current < 0.44 ? 0 : spread;
      separation.current = quiet
        ? goal
        : MathUtils.damp(separation.current, goal, 5, dt);
      if (Math.abs(separation.current - goal) > 0.001) invalidate();
      else separation.current = goal;
    }
    const x = r.x - (isGlasses ? 0.155 : 0) + intro * 0.17,
      y = r.y + (bloom ? 0.22 + 0.43 * separation.current : 0) + intro * 0.92;
    g.rotation.x = quiet ? x : MathUtils.damp(g.rotation.x, x, 16, dt);
    g.rotation.y = quiet ? y : MathUtils.damp(g.rotation.y, y, 16, dt);
    g.rotation.z = isGlasses ? 0.18 : 0.04;
    if (
      intro > 0 ||
      Math.abs(g.rotation.x - x) + Math.abs(g.rotation.y - y) > 0.0001
    )
      invalidate();
  }, -2);

  // After the headband, cushions and driver have moved for this frame.
  useFrame(({ camera, size, invalidate }, dt) => {
    const g = obj.current;
    if (!g || !(camera instanceof PerspectiveCamera)) return;
    const expandedFit = Math.min(viewport.width / 7.15, viewport.height / 5.05);
    const scale = bloom
      ? MathUtils.lerp(fit, expandedFit, separation.current)
      : fit;
    const lift = studio ? Math.sin(signals.current.time * 1.6) * 0.025 : 0.12;
    if (
      frame.fit(
        g,
        camera,
        size.width,
        size.height,
        scale * (1 - (1 - start.current) ** 3 * 0.35),
        zoom,
        lift,
        Math.min(dt, 0.06),
        quiet,
      )
    )
      invalidate();
  });
  return (
    <group ref={obj} rotation={[-0.05, -0.68, 0]}>
      {isGlasses ? (
        scan !== undefined && !quiet ? (
          <Laser replay={scan} />
        ) : (
          <Glasses tint={tint} />
        )
      ) : (
        <Headphones
          pink={id === 5}
          separation={bloom ? separation : undefined}
        />
      )}
      {bloom && <LightStage effect="BLOOM" signals={signals} screen />}
    </group>
  );
}
export default function Viewer({
  id,
  name,
  studio = false,
  spread = 0,
  scan,
  preview = false,
  light = 2,
  spin = true,
  zoom = 0,
  reset = 0,
  stop,
  onFailure,
}: Props) {
  const quiet = useQuiet();
  const rotation = useRef<Rotation>(initial());
  const redraw = useRef<() => void>(() => {});
  const paused = useRef(false);
  const visible = useRef(true);
  const container = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    a: number;
    b: number;
  } | null>(null);
  const [lost, setLost] = useState(false);
  const [key, fill] = lighting[light];
  useEffect(() => {
    rotation.current = initial();
    gesture.current = null;
    redraw.current();
  }, [id, reset]);
  useEffect(() => {
    paused.current = quiet || !spin;
    redraw.current();
  }, [quiet, spin]);
  useEffect(() => {
    const target = container.current!;
    let inView = true;
    const update = () => {
      visible.current = inView && !document.hidden;
      if (visible.current) redraw.current();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(target);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  function freeze() {
    paused.current = true;
    stop?.();
    rotation.current.moved = true;
  }
  function rotate(x: number, y: number) {
    const r = rotation.current;
    r.x = MathUtils.clamp(x, -1.12, 1.12);
    r.y = y;
    redraw.current();
  }
  return (
    <div
      ref={container}
      className="model"
      tabIndex={preview ? -1 : 0}
      inert={preview}
      role="group"
      aria-label={"Modelo 3D de " + name}
      onKeyDown={(e) => {
        if (!e.key.startsWith("Arrow")) return;
        e.preventDefault();
        freeze();
        const { x, y } = rotation.current;
        rotate(
          x +
            (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp")) * 0.2,
          y +
            (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")) *
              0.32,
        );
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        freeze();
        const r = rotation.current;
        gesture.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          a: r.x,
          b: r.y,
        };
      }}
      onPointerMove={(e) => {
        const g = gesture.current;
        if (!g || e.pointerId !== g.id) return;
        const sensitivity = 5.7 / Math.max(250, e.currentTarget.clientWidth);
        rotate(
          g.a + (e.clientY - g.y) * sensitivity * 0.72,
          g.b + (e.clientX - g.x) * sensitivity,
        );
      }}
      onLostPointerCapture={(e) => {
        if (gesture.current?.id === e.pointerId) gesture.current = null;
      }}
      onPointerCancel={() => {
        gesture.current = null;
      }}
    >
      {lost ? (
        <p className="loading">
          Vista 3D no disponible. Puedes volver a la foto.
        </p>
      ) : (
        <Guard onFailure={onFailure}>
          <Canvas
            frameloop="demand"
            dpr={[1, studio ? 1.5 : 1.75]}
            camera={{ position: [0, 0, 10], fov: 31 }}
            gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
            onCreated={(state) => {
              redraw.current = state.invalidate;
            }}
          >
            <Lifecycle
              onFailure={() => {
                setLost(true);
                onFailure?.();
              }}
            />
            <hemisphereLight intensity={1.5} />
            <directionalLight position={[4, 6, 4]} intensity={2.65} />
            <directionalLight
              position={[-4, 3, -3]}
              color={key}
              intensity={studio ? 8 : 2}
            />
            <directionalLight
              position={[4, 2, -3]}
              color={studio && id === 5 && light === 0 ? "#ffb677" : fill}
              intensity={studio ? 9 : 2}
            />
            <directionalLight
              position={[-2, -2, 2]}
              color={fill}
              intensity={studio ? 1.2 : 0.38}
            />
            <Turntable
              key={id}
              id={id}
              studio={studio}
              quiet={quiet}
              zoom={zoom}
              tint={key}
              spread={spread}
              scan={scan}
              advance={(dt) => {
                const r = rotation.current;
                if (!paused.current && visible.current && !quiet && spin) {
                  const last = r.idle;
                  r.idle += dt;
                  // Sweep the front of the product. Preserve the user's chosen angle on resume.
                  r.y +=
                    (studio && id === 5 ? 0.135 : 0.3) *
                    (Math.sin(r.idle * 0.78) - Math.sin(last * 0.78));
                  r.x +=
                    0.085 * (Math.sin(r.idle * 1.1) - Math.sin(last * 1.1));
                  redraw.current();
                }
                return r;
              }}
            />
          </Canvas>
        </Guard>
      )}
    </div>
  );
}
