import { Component, useEffect, useMemo, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import {
  BufferGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  Color,
  Vector3,
  DoubleSide,
  BackSide,
} from "three";
function shield() {
  const data = [],
    tris = [],
    rim = [],
    nose = [],
    edge = [];
  for (let i = 0; i <= 120; i++) {
    const u = i / 60 - 1,
      t = Math.abs(u);
    const x = 1.65 * u,
      z = 1.49 - 0.75 * u * u - 0.15 * u ** 6;
    const floor =
      -0.69 +
      0.32 * t * t +
      0.24 * t ** 10 +
      0.6 * Math.exp(-((t / 0.121) ** 2));
    const top =
      0.64 + 0.047 * Math.sin(t * Math.PI) - 0.12 * t * t - 0.1 * t ** 12;
    const inset = 1 - 0.044 * t ** 4;
    data.push(x * inset, floor, z - 0.12, x, top, z);
    rim.push(new Vector3(x, top, z));
    edge.push(new Vector3(x * inset, floor, z - 0.12));
    if (t < 0.19) nose.push(new Vector3(x, floor - 0.025, z - 0.14));
    const j = i * 2;
    if (i < 120) tris.push(j, j + 2, j + 1, j + 2, j + 3, j + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(data, 3));
  geometry.setIndex(tris);
  geometry.computeVertexNormals();
  // Connect the two shield faces along the perimeter, including the nose cut.
  const contour = [...rim, ...edge.slice().reverse(), rim[0]];
  const bevel = new BufferGeometry();
  const sides: number[] = [],
    faces: number[] = [];
  contour.forEach(({ x, y, z }, i) => {
    sides.push(x, y, z, x, y, z - 0.046);
    const j = i * 2;
    if (i) faces.push(j - 2, j - 1, j, j, j - 1, j + 1);
  });
  bevel.setAttribute("position", new Float32BufferAttribute(sides, 3));
  bevel.setIndex(faces);
  bevel.computeVertexNormals();
  return { geometry, bevel, rim, nose, edge };
}
const vertex = `
varying vec3 n;
varying vec3 eye;
varying vec3 local;
void main(){
vec4 mv=modelViewMatrix*vec4(position,1.);
eye=normalize(-mv.xyz);
local=position;
n=normalMatrix*normal;
gl_Position=projectionMatrix*mv;
}`;
const fragment = `
uniform vec3 wash;
varying vec3 n;
varying vec3 eye;
varying vec3 local;
void main(){
vec3 r=reflect(-normalize(eye),normalize(n));
// Reflected skyline. Its azimuth travels across the curved visor with the viewer.
float angle=atan(r.x,r.z)*4.8;
float horizon=local.y+.19+.10*r.y+.085*local.x*local.x;
float cell=floor(angle);
float seed=fract(sin(cell*71.61+2.7)*412.31);
float tower=-.23+seed*seed*.32;
float span=abs(fract(angle)-.5);
tower-=.055*smoothstep(.23,.25,span)+.23*smoothstep(.43,.48,span);
tower+=.10*(1.-smoothstep(.01,.035,span))*step(.8,seed);
float city=1.-smoothstep(tower-.015,tower+.015,horizon);
float windows=step(.62,fract(angle*6.))*step(.64,fract(horizon*24.));
float glow=smoothstep(-.51,.52,local.y);
float f=abs(r.x+.14*r.y);
vec3 col=mix(vec3(.62,.001,.008), vec3(1.,.055,.001),smoothstep(.05,.67,f));
col=mix(col,vec3(1.,.45,.001),smoothstep(.7,.99,f));
float band=r.y-.15*r.x;
col*=.5+.5*smoothstep(-.22,.33,band);
col+=vec3(.33,.09,.015)*smoothstep(.34,.43,band);
col+=vec3(1.,.82,.55)*pow(max(0.,dot(r,normalize(vec3(.54,.55,.65)))),38.);
col+=vec3(.14,.077,.01)*smoothstep(.93,1.,abs(r.x));

float a=r.x-r.y*.23;
float b=r.y+.14*r.x;
float strip=smoothstep(.48,.49,a)*(1.-smoothstep(.55,.59,a));
float gloss=smoothstep(.2,.215,b)*(1.-smoothstep(.64,.71,b));
col*=.85+.48*gloss;
col*=vec3(1.,.73,.66)*(.21+.88*glow);
col*=1.-.65*city;
col+=city*windows*vec3(.18,.045,.006)*(.55+.45*sin(cell*47.));
col+=vec3(1.,.42,.08)*.46*exp(-28.*abs(a-.52));
col+=vec3(1.,.68,.25)*.74*exp(-78.*abs(a-.505));
col+=strip*vec3(1.,.62,.17)*smoothstep(-.38,.38,r.y);
col+=vec3(1.,.55,.3)*.45*exp(-52.*abs(a+.74));
col+=wash*(.06*gloss+.56*pow(max(0.,1.-abs(dot(normalize(eye),normalize(n)))),3.));
gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`;
// A smoked inner coating with a narrow cool rim and soft studio reflections.
const lining = `
uniform vec3 wash;
varying vec3 n;
varying vec3 eye;
varying vec3 local;
void main(){
  vec3 v=normalize(eye);
  vec3 N=-normalize(n);
  vec3 r=reflect(-v,N);
  float fresnel=pow(1.-clamp(dot(v,N),0.,1.),3.);
  float strip=exp(-15.*abs(r.x+.22*r.y-.18));
  float sky=smoothstep(-.22,.58,r.y+.32*local.y);
  float softbox=smoothstep(.44,.48,-r.x+r.y*.28)*(1.-smoothstep(.5,.72,-r.x+r.y*.28));
  vec3 base=mix(vec3(.006,.009,.017),vec3(.052,.085,.138),sky);
  vec3 col=base+vec3(.15,.18,.21)*strip+(.012+.065*softbox)*wash;
  col+=fresnel*(vec3(.12,.16,.23)+.15*wash);
  gl_FragColor=vec4(col,.8+.2*fresnel);
  #include <colorspace_fragment>
}`;
function Trim({ path, radius }: { path: Vector3[]; radius: number }) {
  const curve = useMemo(() => new CatmullRomCurve3(path), [path]);
  return (
    <mesh>
      <tubeGeometry args={[curve, 72, radius, 12, false]} />
      <meshStandardMaterial color="#252331" metalness={0.37} roughness={0.25} />
    </mesh>
  );
}
export function Glasses({ tint }: { tint: string }) {
  const uniforms = useMemo(
    () => ({ wash: { value: new Color(tint) } }),
    [tint],
  );
  const { geometry, bevel, rim, nose, edge } = useMemo(() => shield(), []);

  const arms = useMemo(
    () =>
      [-1, 1].map((side) => [
        new Vector3(1.63 * side, 0.426, 0.59),
        new Vector3(1.71 * side, 0.4, 0.26),
        new Vector3(1.68 * side, 0.32, -1.16),
        new Vector3(1.56 * side, 0.12, -1.68),
        new Vector3(1.49 * side, -0.14, -1.93),
      ]),
    [],
  );
  return (
    <group scale={[1, 0.88, 1]}>
      <mesh geometry={geometry}>
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fragment}
        />
      </mesh>
      <mesh geometry={geometry} position-z={-0.046}>
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={lining}
          transparent
          side={BackSide}
        />
      </mesh>
      <mesh geometry={bevel}>
        <meshStandardMaterial
          color="#54495a"
          metalness={0.6}
          roughness={0.23}
          side={DoubleSide}
        />
      </mesh>
      <Trim path={rim} radius={0.079} />
      <Trim path={nose} radius={0.064} />
      <Trim path={edge} radius={0.015} />
      {arms.map((arm, i) => (
        <group key={i}>
          <Trim path={arm} radius={0.094} />
          <mesh
            position={[i === 0 ? -1.665 : 1.665, 0.417, 0.39]}
            rotation={[-0.01, i === 0 ? 0.12 : -0.12, 0]}
            scale={[0.114, 0.148, 0.385]}
          >
            <sphereGeometry args={[1, 40, 28]} />
            <meshStandardMaterial
              color="#201e2a"
              roughness={0.28}
              metalness={0.32}
            />
          </mesh>
          <group
            position={[(i === 0 ? -1 : 1) * 1.769, 0.409, 0.315]}
            rotation-z={Math.PI / 2}
          >
            <mesh>
              <cylinderGeometry args={[0.065, 0.065, 0.032, 24]} />
              <meshStandardMaterial
                color="#9296a4"
                metalness={0.68}
                roughness={0.32}
              />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.033, 0.033, 0.037, 20]} />
              <meshStandardMaterial
                color="#1c1c25"
                metalness={0.36}
                roughness={0.34}
              />
            </mesh>
          </group>
          <mesh position={[i === 0 ? -1.49 : 1.49, -0.14, -1.93]}>
            <sphereGeometry args={[0.094, 24, 18]} />
            <meshStandardMaterial color="#252331" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
export class Guard extends Component<{
  children: ReactNode;
  onFailure?: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure?.();
  }
  render() {
    return this.state.failed ? (
      <p className="loading">
        Vista 3D no disponible. Puedes volver a la foto.
      </p>
    ) : (
      this.props.children
    );
  }
}
export function Lifecycle({ onFailure }: { onFailure: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onFailure);
    return () => canvas.removeEventListener("webglcontextlost", onFailure);
  }, [gl, onFailure]);
  return null;
}
