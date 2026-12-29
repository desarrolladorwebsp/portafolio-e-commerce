import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { Group, MathUtils } from "three";
import { Glasses, Guard, Lifecycle } from "./Models";
import { Headphones } from "./Headphones";
import { LightStage, PulseField, initialSignals } from "./LightStage";
import {
  bloomSpread,
  smooth,
  featured,
  stops,
  type Playhead,
} from "./sequence";

type Props = {
  head: RefObject<Playhead>;
  index: number;
  ready: () => void;
  fail: () => void;
};
const mix = MathUtils.lerp;
function Choreography({ head, index, ready }: Omit<Props, "fail">) {
  const world = useRef<Group>(null);
  const visor = useRef<Group>(null);
  const signals = useRef(initialSignals());
  const separation = useRef(0);
  const bloomTime = useRef(0);
  const started = useRef(false);
  const elapsed = useRef(0);
  const budget = useRef({ samples: 0, slow: 0, level: 0 });
  const setDpr = useThree((s) => s.setDpr);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    const ref = head.current;
    const redraw = () => invalidate();
    const trigger = () => {
      signals.current.pulse = 1;
      invalidate();
    };
    ref.updates.addEventListener("pulse", trigger);
    ref.updates.addEventListener("draw", redraw);
    invalidate();
    return () => {
      ref.updates.removeEventListener("pulse", trigger);
      ref.updates.removeEventListener("draw", redraw);
    };
  }, [head, invalidate, index]);
  useFrame(({ viewport: { width: w, height: h } }, dt) => {
    const frame = head.current;
    const objects = world.current;
    if (!objects) return;
    // Report a mounted renderer even when it finished loading below the fold.
    if (!started.current) {
      started.current = true;
      ready();
    }
    if (!frame.active) return;
    const t = frame.progress;
    const mobile = frame.portrait;
    const room = mobile ? h * frame.freeHeight : h;
    const delta = Math.min(dt, 0.08);
    // Ignore sleep/resume and isolated hitches. First reduce particle count,
    // then the render resolution. No React state changes in the steady loop.
    const cost = budget.current;
    if (t > 0.18 && dt > 0 && dt < 0.25 && cost.level < 2) {
      cost.samples++;
      if (dt > 1 / 30) cost.slow++;
      if (cost.samples >= 48) {
        if (cost.slow > 14) {
          cost.level++;
          if (cost.level === 2) setDpr(1);
        }
        cost.samples = cost.slow = 0;
      }
    }
    elapsed.current += delta;
    const time = elapsed.current;
    const reveal = smooth(0, stops[0], t);
    // Nova belongs to the cover only. Retract it before Pulse settles.
    const lens = visor.current!;
    const retreat = smooth(0.01, 0.255, t);
    lens.visible = index === 0 && retreat < 1;
    if (lens.visible) {
      lens.scale.setScalar(w * (mobile ? 0.079 : 0.094) * (1 - retreat));
      lens.position.set(
        w * (mobile ? 0.27 : 0.19),
        h * (0.5 - (mobile ? frame.titleY : 0.728) + retreat * 0.1),
        0,
      );
      lens.rotation.set(
        -0.24,
        -0.54 + 0.043 * (1 - smooth(0, 1.7, time)) - retreat * 0.8,
        0.14,
      );
    }
    const beat = signals.current;
    beat.time = time + t * 0.72;
    beat.reveal = reveal;
    beat.textEdge = frame.textEdge;
    beat.pulseFloor = frame.pulseFloor;
    beat.sparse = cost.level > 0;
    beat.pulse = Math.max(0, beat.pulse - delta * 0.84);
    // Start assembled on every entrance. Time only runs while the stage is active.
    bloomTime.current = t < 0.82 ? 0 : bloomTime.current + delta;
    separation.current = bloomSpread(bloomTime.current) * smooth(0.8, 0.89, t);
    const float = Math.sin(time * 1.6);
    const sway = Math.sin(time * 0.93);
    const exchange = smooth(0.56, 0.94, t);
    for (let i = 0; i < featured.length; i++) {
      const g = objects.children[i];
      const model = g.children[0];
      const sound = featured[i] === 1;
      const enter = sound
        ? index === 1
          ? 1
          : smooth(0.035, 0.46, t)
        : exchange;
      const exit = sound ? exchange : 0;
      g.visible = enter > 0 && exit < 1;
      if (!g.visible) continue;
      const cover = Math.min(w * (mobile ? 0.079 : 0.094), h * 0.104);
      const edge = mobile ? 0 : frame.textEdge;
      const safeW = w * (1 - edge);
      const waveRoom = Math.min(room, h * frame.pulseFloor);
      const large = Math.min(
        safeW / (mobile ? 4.28 : 4.8),
        sound ? waveRoom / 4.32 : room / (mobile ? 4.68 : 4.95),
      );
      const shift = 1 - enter - exit;
      const scale = mix(cover, large, reveal) * (1 - 0.77 * Math.abs(shift));
      const kick = sound
        ? 0.045 * beat.pulse + 0.005 * Math.sin(time * 5.6)
        : 0;
      const spread = !sound ? separation.current : 0;
      g.scale.setScalar(
        scale * (1 + kick) * (!sound ? 0.93 - 0.274 * spread : 1),
      );
      const x = mix(
        mobile ? 0.77 : 0.69,
        mobile ? 0.5 : 0.506 + edge * 0.49,
        reveal,
      );
      const y = mix(
        mobile ? frame.titleY : 0.728,
        sound
          ? (waveRoom / h) * 0.519
          : mobile
            ? frame.freeHeight * 0.505
            : 0.484,
        reveal,
      );
      g.position.set(
        w * (x - 0.5 + (mobile ? 0.565 : 0.487) * shift + 0.21 * shift ** 3),
        h * (0.5 - y + Math.sin(shift * Math.PI) * (mobile ? 0.062 : 0.14)) +
          scale * (0.028 * float + frame.py * 0.04),
        0,
      );
      const journey = (t - stops[i]) * 3.4;
      const drift = 1 - 0.88 * spread;
      model.rotation.set(
        0.04 + drift * (0.042 * float + frame.py * 0.1) + 0.44 * shift,
        -0.56 +
          0.59 * smooth(0, 0.85, spread) +
          drift * ((sound ? 0.19 : 0.12) * sway + frame.px * 0.19) +
          journey * (sound ? reveal : 1) +
          shift * 1.5,
        -0.06 + drift * 0.034 * sway - 0.59 * shift,
      );
      model.position.y = sound ? 0.06 * beat.pulse : 0;
    }
    // The small visor settles once. Scroll and resize invalidate on demand.
    if (t > 0 || index === 1 || (index === 0 && time < 1.7)) invalidate();
  }, -2);
  return (
    <>
      <group ref={visor}>
        <Glasses tint="#fc246a" />
      </group>
      <group ref={world}>
        {featured.map((id) => (
          <group key={id}>
            <group>
              <Headphones
                pink={id === 5}
                separation={id === 5 ? separation : undefined}
              />
            </group>
            <LightStage
              effect={id === 1 ? "WAVE" : "BLOOM"}
              signals={signals}
            />
            {id === 1 && <PulseField signals={signals} />}
          </group>
        ))}
      </group>
    </>
  );
}
export default function Flight({ fail, ...props }: Props) {
  return (
    <Guard onFailure={fail}>
      <Canvas
        orthographic
        frameloop="demand"
        camera={{ position: [0, 0, 80], zoom: 20, near: 0.1, far: 640 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        style={{ pointerEvents: "none" }}
      >
        <Lifecycle onFailure={fail} />
        <hemisphereLight intensity={1.65} />
        <directionalLight position={[4, 5, 4]} intensity={3.5} />
        <directionalLight
          position={[-4, 3, -3]}
          color="#ff189e"
          intensity={11}
        />
        <directionalLight
          position={[4, 1, -3]}
          color="#449cff"
          intensity={10}
        />
        <directionalLight
          position={[-1, -3, 2]}
          color="#ff796d"
          intensity={1.25}
        />
        <Choreography {...props} />
      </Canvas>
    </Guard>
  );
}
