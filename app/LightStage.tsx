import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferGeometry, ShaderMaterial } from "three";

export type Signals = {
  time: number;
  pulse: number;
  reveal: number;
  scan: number;
  textEdge: number;
  pulseFloor: number;
  sparse: boolean;
};
export const initialSignals = (): Signals => ({
  time: 0,
  pulse: 0,
  reveal: 0,
  scan: -1,
  textEdge: 0,
  pulseFloor: 1,
  sparse: false,
});
type SignalRef = RefObject<Signals>;

// The flight effects travel with the model. Detail and studio effects stay
// aligned with the camera when the user rotates or enlarges the product.
const vertex = `varying vec2 v; varying float screenX;
void main(){
 v=uv;
 #ifdef SCREEN
 gl_Position=vec4(position.xy,0.99999,1.);
 #else
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #endif
 screenX=.5+.5*gl_Position.x/gl_Position.w;
}`;
const frag = `
varying vec2 v; varying float screenX;
uniform float t,aspect,scan,pulse,edge;
#define TAU 6.283185307
float beam(float x,float s){return exp(-abs(x)*s);}
vec3 glow(float d,vec3 c){return c*(.23*beam(d,9.)+.9*beam(d,63.))+vec3(1.,.74,.65)*beam(d,290.);}
void main(){
 vec2 p=(v-.5)*vec2(aspect,1.)/min(1.,aspect);
 vec3 col=vec3(.0);float a=t*TAU;
 #if defined(WAVE)
 vec2 q=p+vec2(0.,.055);float j=floor(q.x*52.);
 float f=(.52+.48*sin(j*1.7+a*3.))*(.58+.42*sin(j*.47-a*2.));
 float height=(.11+f*.25+.15*pulse)*(1.-smoothstep(.31,.58,abs(q.x)));
 float d=length(vec2((fract(q.x*52.)-.5)/52.,max(abs(q.y-height*.5)-height*.5,0.)));
 vec3 ink=mix(vec3(.015,.74,1.),vec3(.86,.095,1.),smoothstep(-.36,.36,p.x));
 col=(ink*(beam(d,450.)+beam(d,82.)*.38)+.62*beam(d,840.))*(1.-smoothstep(.43,.59,abs(p.x)));
 col+=ink*.35*beam(q.y-.05,6.)+vec3(.02,.06,.25)*beam(length(p),3.);
 #elif defined(SCAN)
 vec3 neon=vec3(.01,1.,.72);
 float r=length(p);
 float angle=atan(p.y,p.x);
 float ring=abs(r-.36);
 float ruler=pow(.5+.5*cos(angle*160.),14.)*step(.346,r)*step(r,.372);
 float x=(v.x-scan)*max(1.,aspect);
 col=neon*(ruler*.82+beam(ring,510.)*.46+beam(r,4.)*.26);
 vec2 corner=abs(p)-vec2(.406,.269);
 col+=neon*(beam(corner.x,480.)*step(-.07,corner.y)*step(corner.y,0.)+beam(corner.y,480.)*step(-.07,corner.x)*step(corner.x,0.));
 col+=glow(x*2.,neon)*(1.-smoothstep(.28,.46,abs(p.y)));
 #else
 for(int k=0;k<3;k++){
 float j=float(k);
 float d=abs(p.y-(.29+.033*j)*cos(4.7*p.x+a+j*.39));
 col+=glow(d*1.5,vec3(1.,.33,.48))*.44*(.52+.47*sin(7.*p.x+a+j));
 }
 col+=vec3(.54,.05,.3)*beam(length(p),3.);
 #endif
 float fade=(1.-smoothstep(.30,.46,abs(v.y-.5)))*(1.-smoothstep(.34,.5,abs(v.x-.5)));
 // Keep unlit pixels transparent on top of the studio photography.
 float alpha=clamp(max(col.r,max(col.g,col.b))*2.2,.001,1.);
 if(edge>0.)fade*=smoothstep(edge,edge+.11,screenX);
 gl_FragColor=vec4(col/alpha,fade*alpha);
}`;

export function LightStage({
  effect,
  signals,
  screen = false,
}: {
  effect: "WAVE" | "SCAN" | "BLOOM";
  signals: SignalRef;
  screen?: boolean;
}) {
  const shader = useRef<ShaderMaterial>(null);
  const defines = useMemo(
    () => (screen ? { [effect]: 1, SCREEN: 1 } : { [effect]: 1 }),
    [effect, screen],
  );
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      aspect: { value: 1 },
      edge: { value: 0 },
      pulse: { value: 0 },
      scan: { value: -1 },
    }),
    [],
  );
  useFrame(({ size }) => {
    const u = shader.current!.uniforms;
    const s = signals.current;
    u.t.value = s.time / 6;
    u.aspect.value = screen ? size.width / size.height : 1;
    u.scan.value = s.scan;
    u.edge.value = s.textEdge;
    u.pulse.value = s.pulse;
  });
  const span = screen ? 2 : 6;
  return (
    <mesh
      userData={{ backdrop: true }}
      frustumCulled={false}
      position-z={-4}
      renderOrder={-4}
    >
      <planeGeometry args={[span, span]} />
      <shaderMaterial
        transparent
        ref={shader}
        depthWrite={false}
        defines={defines}
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={frag}
      />
    </mesh>
  );
}

export function PulseField({ signals }: { signals: SignalRef }) {
  const dots = useRef<ShaderMaterial>(null);
  const pointsRef = useRef<BufferGeometry>(null);
  const compact = useThree((state) => state.size.width < 620);
  const grid = useMemo(() => {
    const points = [];
    const halfX = compact ? 52 : 88,
      halfZ = compact ? 30 : 52;
    // Interleave columns so halving the draw range keeps the full wave.
    for (let pass = 0; pass < 2; pass++)
      for (let x = -halfX + pass; x <= halfX; x += 2)
        for (let z = -halfZ; z <= halfZ; z++)
          points.push((x * 4.2) / halfX, 0, (z * 3.64) / halfZ);
    return new Float32Array(points);
  }, [compact]);
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      pulse: { value: 0 },
      pixel: { value: 1 },
      yLimit: { value: 1 },
      edge: { value: 0 },
    }),
    [],
  );
  useFrame(({ gl }) => {
    const u = dots.current!.uniforms;
    u.t.value = signals.current.time / 6;
    u.pulse.value = signals.current.pulse;
    u.yLimit.value = signals.current.pulseFloor;
    u.edge.value = signals.current.textEdge;
    pointsRef.current!.setDrawRange(
      0,
      signals.current.sparse ? (compact ? 53 * 61 : 89 * 105) : grid.length / 3,
    );
    u.pixel.value = gl.getPixelRatio() * (compact ? 1.8 : 2.1);
  });
  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={pointsRef}>
        <bufferAttribute attach="attributes-position" args={[grid, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={dots}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        vertexShader={`uniform float t,pulse,pixel,yLimit,edge;varying vec3 c;void main(){
 vec3 p=position;
 float r=length(p.xz);
 float a=t*6.2831853;
 float h=sin(4.8*r-3.*a)+.74*sin(p.x*3.-p.z*2.+a*2.);
 float splash=pulse*.44*cos(5.*r+8.*pulse);
 p.y=-1.37-.13*p.z+.205*h+.14*sin(6.*p.z+a*3.)+splash;
 // Fan the rows towards the camera, like a perspective grid under the cups.
 p.x=p.x*(1.+.072*p.z)+.11*sin(p.z*1.4+a);
 // The main field passes behind both rigid cups, which write depth.
 // Only a low, dim fringe can pass in front of their bottom edges.
 float fringe=smoothstep(2.45,3.35,p.z);
 p.y-=fringe*.25;
 float z=mix(-6.+p.z,2.8,fringe);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xy,z,1.);
 vec2 screen=.5+.5*gl_Position.xy/gl_Position.w;
 float gate=smoothstep(1.-yLimit,1.-yLimit+.055,screen.y);
 if(edge>0.)gate*=smoothstep(edge,edge+.095,screen.x);
 gate*=1.-fringe*smoothstep(-1.96,-1.6,p.y);
 gl_PointSize=pixel*(1.14+.13*h+.24*pulse+.07*p.z);
 c=mix(vec3(.01,.55,1.),vec3(.76,.11,1.),smoothstep(-2.8,2.8,p.x))*(.61+.23*h+.25*pulse)*(1.-smoothstep(1.64,2.83,abs(p.x)))*(1.-smoothstep(3.,3.65,abs(p.z)))*gate*(1.-.65*fringe);
 }`}
        fragmentShader={`varying vec3 c;void main(){float alpha=clamp(max(c.b,c.g),.001,1.);
 gl_FragColor=vec4(c/alpha,alpha*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`}
      />
    </points>
  );
}
