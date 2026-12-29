import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, Mesh, ShaderMaterial } from "three";
import type { Signals } from "./LightStage";
import { smooth } from "./sequence";

// Project each cross-section of a curved tunnel with its own vanishing point.
// The product keeps the storefront's orthographic camera and stays in front.
const vertex = `
uniform float time, open;
varying vec2 st;
varying float screenX;
void main() {
  st=uv;
  float angle=6.2831853*uv.x;
  float depth=uv.y*4.55-.41;
  float radius=exp(-depth)*(1.-smoothstep(3.7,4.14,depth));
  float travel=1.-radius;
  vec2 axis=vec2(1.02+.13*sin(time*.67),-.54+.13*cos(time*.83));
  vec2 bend=vec2(.24*sin(time*.62+depth*2.),.22*cos(time*.56+depth*2.));
  vec2 center=vec2(.04,-.02)+travel*(axis+radius*bend);
  vec2 arc=vec2(cos(angle),sin(angle));
  arc.y+=.18*arc.x;
  vec2 xy=center+arc*vec2(2.21,1.53)*radius;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(xy*(.62+.38*open),-3.5-3.*depth,1.);
  screenX=.5+.5*gl_Position.x/gl_Position.w;
}`;

// A hot toroidal lip, braided plasma streams and an unlit passage behind them.
const fragment = `
varying vec2 st;
varying float screenX;
uniform float time, open;
uniform float copyEdge;
const float tau=6.2831853;
float band(float d, float w){return exp(-abs(d)*w);}
float hash(float i){return fract(sin(i*124.85)*4375.57);}
void main(){
  float theta=st.x*tau;
  float z=st.y*4.55-.41;
  float t=time*.83;
  float u=theta-t+z*1.8;
  float a=u+.15*sin(4.*u+z*3.+t)+.1*cos(7.*theta-2.*t+z*1.9);
  float swirl=sin(3.*a+z*2.)*.5+.5;
  float edge=z+.012*sin(7.*theta+2.*t)+.006*sin(15.*theta-3.*t);
  float wave=.5+.5*cos(33.*a+z*8.-t*2.);
  float veil=.5+.5*cos(14.*a-z*5.+t+sin(8.*a));
  float ribbon=.5+.5*cos(6.*a+z*6.+cos(3.*u));
  vec3 hot=mix(vec3(1.,.045,.33),vec3(1.,.55,.045),smoothstep(.2,.95,swirl));
  vec3 cold=mix(vec3(.32,.035,.99),vec3(.93,.025,.55),veil);
  vec3 ink=mix(cold,hot,band(edge,3.));
  float lip=band(edge,17.)*.91+band(edge,5.)*.41;
  float tracer=band(edge-.044*sin(5.*a+t),93.)+.67*band(edge+.077*cos(4.*a-t),133.);
  float inner=smoothstep(-.03,.12,z);
  float ring=z*4.8-t*.94+.19*sin(a*3.-t);
  float rib=band(fract(ring)-.5,23.)*ribbon;
  float stream=(.08+.36*veil*veil+.38*pow(ribbon,5.)+.28*wave*wave)*(.24+.76*swirl);
  vec3 col=ink*(lip+tracer*.92+band(z,3.)*.42*veil);
  col+=vec3(1.,.86,.64)*band(edge,124.)*(.6+swirl);
  col+=inner*(cold*(stream+.29*rib)+hot*pow(wave,9.)*ribbon*.39)*exp(-z*.83);
  // Azimuthal lanes of embers, moving at different speeds along the wall.
  float lane=st.x*360.;
  float n=hash(floor(lane));
  float point=fract(z*(1.+n)+n*53.+time*(.33+n*.61))-.5;
  float spark=band(fract(lane)-.5,7.)*band(point,69.)*step(.51,n);
  col+=vec3(1.,.72,.32)*spark*3.6;
  col+=vec3(1.,.17,.035)*band(z-.022,23.)*pow(.5+.5*cos(theta*4.-t*3.),9.);
  col=mix(col,vec3(.024,.008,.056),smoothstep(1.04,3.42,z));
  // Secondary light reflected off the far bend defines the throat.
  col+=vec3(.28,.12,1.)*band(z-1.08+.076*sin(4.*u),5.6)*(.45+veil);
  col+=vec3(.95,.11,.55)*band(z-1.35+.09*sin(5.*u),22.)*ribbon;
  col+=vec3(.81,.24,.55)*band(z-1.78+.061*cos(3.*a),15.)*(.5+.5*wave);
  float opacity=smoothstep(-.41,-.025,z);
  if(copyEdge>0.) opacity*=smoothstep(copyEdge,copyEdge+.105,screenX);
  gl_FragColor=vec4(col,opacity*open);
}`;

export function SolarPortal({ signals }: { signals: RefObject<Signals> }) {
  const mesh = useRef<Mesh>(null);
  const shader = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ time: { value: 0 }, open: { value: 0 }, copyEdge: { value: 0 } }),
    [],
  );
  useFrame(() => {
    const u = shader.current!.uniforms;
    u.time.value = signals.current.time;
    u.copyEdge.value = signals.current.textEdge;
    u.open.value = smooth(0.28, 0.94, signals.current.reveal);
    mesh.current!.visible = u.open.value > 0;
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-4}>
      <planeGeometry args={[1, 1, 128, 58]} />
      <shaderMaterial
        ref={shader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={vertex}
        fragmentShader={fragment}
        side={DoubleSide}
        forceSinglePass
      />
    </mesh>
  );
}
