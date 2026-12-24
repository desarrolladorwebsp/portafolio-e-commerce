import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Color, Group, MathUtils, ShaderMaterial } from "three";
import { Glasses, Guard, Lifecycle } from "./Models";
import { Headphones } from "./Headphones";
import { smooth, orderFor, stops, type Playhead } from "./sequence";

// A pair of illuminated ellipses on a transparent plane behind the object.
// Light pulses advance along each curve in local space, with a wider halo.
const vertex = `
varying vec2 v;
void main(){
 v=(uv*2.0-1.0)*1.17;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const fragment = `
varying vec2 v;
uniform float time;
uniform vec3 first;
uniform vec3 second;
vec3 orbit(vec2 p,vec3 ink,float phase,float height){
 vec2 uv=vec2(p.x,p.y/height);
 float radius=length(uv);
 float d=abs(radius-.91);
 float w=max(fwidth(radius),.003);
 vec2 comet=vec2(cos(phase),sin(phase))*.91;
 vec2 r=abs(uv-comet)*vec2(1.,height);
 float halo=exp(-d*19.)*.54+exp(-d*6.)*.11;
 float beam=(1.-smoothstep(.0,w*1.25+.006,d));
 float glint=exp(-length(r)*38.)+exp(-r.x*12.-r.y*290.);
 float gain=.58+.42*cos(phase+uv.x*2.+uv.y*3.);
 return (ink*(halo+beam)+vec3(.48)*beam)*gain+glint*(ink+vec3(.85));
}
void main(){
 vec3 color=orbit(vec2(v.x,v.y+.09),first,time,.39)+
 orbit(vec2(v.x*.968,v.y-.27*v.x-.09),second,3.6-time*.74,.55);
 float a=max(color.r,max(color.g,color.b));
 float edge=1.-smoothstep(.97,1.16,max(abs(v.x),abs(v.y)));
 gl_FragColor=vec4(color/max(a,.01),min(1.,a)*edge);
}`;
function Halo({ clock, pink }: { clock: RefObject<number>; pink: boolean }) {
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      first: { value: new Color(pink ? "#ff6054" : "#ffb319") },
      second: { value: new Color("#ff0d9d") },
    }),
    [pink],
  );
  const shader = useRef<ShaderMaterial>(null);
  useFrame(() => {
    if (shader.current) shader.current.uniforms.time.value = clock.current;
  });
  return (
    <mesh rotation={[0, 0, 0.19]} position={[0, -0.13, -3.4]}>
      <planeGeometry args={[6.61, 3.32]} />
      <shaderMaterial
        ref={shader}
        transparent
        depthWrite={false}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
      />
    </mesh>
  );
}
type Props = {
  head: RefObject<Playhead>;
  index: number;
  paused: boolean;
  ready: () => void;
  fail: () => void;
};
const mix = MathUtils.lerp;
function Choreography({ head, index, paused, ready }: Omit<Props, "fail">) {
  const world = useRef<Group>(null);
  const order = useMemo(() => orderFor(index), [index]);
  const clock = useRef(0);
  const started = useRef(false);
  const elapsed = useRef(0);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    const ref = head.current;
    const redraw = () => invalidate();
    ref.updates.addEventListener("draw", redraw);
    invalidate();
    return () => {
      ref.updates.removeEventListener("draw", redraw);
    };
  }, [head, invalidate, paused, index]);
  useFrame(({ viewport: { width: w, height: h } }, dt) => {
    const frame = head.current;
    const objects = world.current;
    if (!objects || !frame.active) return;
    if (!started.current) {
      started.current = true;
      ready();
    }
    const t = frame.progress;
    const mobile = frame.portrait;
    const room = mobile ? h * frame.freeHeight : h;
    if (!paused) elapsed.current += Math.min(dt, 0.05);
    const time = elapsed.current;
    const reveal = smooth(0, 0.24, t);
    clock.current = time * 1.13 + t * 14;
    const float = Math.sin(time * 1.6);
    const sway = Math.sin(time * 0.93);
    for (let i = 0; i < 3; i++) {
      const g = objects.children[i];
      const model = g.children[0];
      const halo = g.children[1];
      const glasses = order[i] === 3;
      const first = i === 0;
      const enter = first
        ? index === 2
          ? smooth(0.035, 0.17, t)
          : 1
        : smooth(i === 1 ? 0.34 : 0.69, i === 1 ? 0.51 : 0.86, t);
      const exit =
        i === 2 ? 0 : smooth(i === 0 ? 0.34 : 0.69, i === 0 ? 0.51 : 0.86, t);
      g.visible = enter > 0 && exit < 1;
      if (!g.visible) continue;
      const startW = w * (mobile ? 0.079 : 0.094);
      const cover = glasses ? startW : Math.min(startW, h * 0.104);
      const large = glasses
        ? Math.min(w / (mobile ? 5.14 : 5.17), room / 3.35)
        : Math.min(w / (mobile ? 4.28 : 4.8), room / (mobile ? 4.38 : 4.74));
      const shift = 1 - enter - exit;
      const scale = mix(cover, large, reveal) * (1 - 0.77 * Math.abs(shift));
      g.scale.setScalar(scale);
      const x = mix(mobile ? 0.77 : 0.69, mobile ? 0.5 : 0.515, reveal);
      const y = mix(
        mobile ? frame.titleY : 0.728,
        mobile ? frame.freeHeight * 0.525 : 0.484,
        reveal,
      );
      g.position.set(
        w * (x - 0.5 + (mobile ? 0.565 : 0.487) * shift + 0.21 * shift ** 3),
        h * (0.5 - y + Math.sin(shift * Math.PI) * (mobile ? 0.062 : 0.14)) +
          scale * (0.058 * float + frame.py * 0.09),
        0,
      );
      const journey = (t - stops[i]) * 4.9;
      model.rotation.set(
        (glasses ? -0.24 : 0.04) +
          0.072 * float +
          frame.py * 0.19 +
          0.44 * shift,
        (glasses ? -0.71 : -0.46) +
          0.24 * sway +
          frame.px * 0.46 +
          journey * (first ? reveal : 1) +
          shift * 1.5 +
          (first ? Math.sin(reveal * Math.PI) * 1.14 : 0),
        (glasses ? 0.14 : -0.09) + 0.056 * sway - 0.59 * shift,
      );
      halo.rotation.z = 0.17 + float * 0.06 + shift * 0.55;
      halo.scale.setScalar(1 - 0.19 * reveal);
      halo.position.y = glasses ? -0.12 : -0.79;
    }
    if (!paused && (index !== 2 || t > 0.035)) invalidate();
  });
  return (
    <group ref={world}>
      {order.map((id) => (
        <group key={id}>
          <group>
            {id === 3 ? (
              <Glasses tint="#fc246a" />
            ) : (
              <Headphones pink={id === 5} />
            )}
          </group>
          <Halo clock={clock} pink={id === 5} />
        </group>
      ))}
    </group>
  );
}
export default function Flight({ fail, ...props }: Props) {
  return (
    <Guard onFailure={fail}>
      <Canvas
        orthographic
        frameloop="demand"
        camera={{ position: [0, 0, 80], zoom: 20, near: 0.1, far: 220 }}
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
