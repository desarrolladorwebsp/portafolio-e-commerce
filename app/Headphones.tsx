import { useMemo, useEffect, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { smooth } from "./sequence";
import { Driver } from "./Driver";
import { makeHousing } from "./AudioGeometry";
import { grain, face, grille } from "./AudioFinish";

const halfPi = Math.PI / 2;
const finishes = [
  {
    shell: "#22232a",
    foam: "#202024",
    edge: "#141419",
    metal: "#5c606e",
    seam: "#454350",
    accent: "#464652",
  },
  {
    shell: "#d1707b",
    foam: "#db8992",
    edge: "#933c52",
    metal: "#df9b70",
    seam: "#f2b5b2",
    accent: "#b45669",
  },
];

function fittings() {
  return {
    neck: new RoundedBoxGeometry(0.172, 0.165, 0.496, 3, 0.05),
    top: new RoundedBoxGeometry(0.163, 0.076, 0.566, 3, 0.032),
    bottom: new RoundedBoxGeometry(0.163, 0.069, 0.502, 3, 0.028),
    button: new RoundedBoxGeometry(0.071, 0.163, 0.033, 3, 0.016),
    port: new RoundedBoxGeometry(0.074, 0.163, 0.022, 3, 0.011),
  };
}

export function Headphones({
  pink,
  separation,
}: {
  pink: boolean;
  separation?: RefObject<number>;
}) {
  const center = useRef<Group>(null);
  const bridge = useRef<Group>(null);
  const pads = useRef<(Group | null)[]>([]);
  const { shell, foam, edge, metal, seam, accent } = finishes[pink ? 1 : 0];
  const form = useMemo(() => ({ ...makeHousing(), ...fittings() }), []);
  const maps = useMemo(
    () => ({
      grain: grain(),
      face: face(pink),
      left: grille(pink, "L"),
      right: grille(pink, "R"),
    }),
    [pink],
  );
  useEffect(
    () => () => Object.values(maps).forEach((texture) => texture.dispose()),
    [maps],
  );
  useEffect(
    () => () => Object.values(form).forEach((g) => g.dispose()),
    [form],
  );
  useFrame(() => {
    if (!separation) return;
    const k = separation.current;
    // Follow the cover with the framing. Both cushions release inward before
    // the driver comes free, and the two rails remain inside their sleeves.
    center.current!.position.x = -1.38 * smooth(0, 1, k);
    bridge.current!.position.y = 0.133 * smooth(0.05, 0.8, k);
    for (const pad of pads.current)
      if (pad) pad.position.x = -0.196 * smooth(0.12, 0.77, k);
  }, -1);
  const soft = {
    color: foam,
    roughness: 0.83,
    map: maps.grain,
    bumpMap: maps.grain,
    bumpScale: pink ? 0.043 : 0.085,
    vertexColors: true,
  };
  const satin = {
    color: shell,
    roughness: 0.46,
    metalness: 0.17,
    vertexColors: true,
  };
  const alloy = {
    color: metal,
    roughness: 0.28,
    metalness: 0.55,
    vertexColors: true,
  };
  return (
    <group position-y={-0.014} rotation={[0, -0.21, 0.095]}>
      <group ref={center}>
        <group ref={bridge}>
          <mesh geometry={form.bridge}>
            <meshStandardMaterial
              {...satin}
              bumpMap={maps.grain}
              bumpScale={0.002}
            />
          </mesh>
          <mesh geometry={form.lining}>
            <meshStandardMaterial {...soft} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} rotation-y={side === 1 ? 0 : Math.PI}>
              <mesh geometry={form.slider}>
                <meshStandardMaterial {...alloy} roughness={0.34} />
              </mesh>
              <mesh geometry={form.keeper}>
                <meshStandardMaterial {...satin} />
              </mesh>
              <mesh
                geometry={form.top}
                position={[1.33, 0.703, 0]}
                rotation-z={-0.29}
              >
                <meshStandardMaterial color={edge} />
              </mesh>
              <mesh geometry={form.joint}>
                <meshStandardMaterial {...alloy} />
              </mesh>
            </group>
          ))}
        </group>
        {[-1, 1].map((side, index) => {
          const lid = (
            <>
              <mesh geometry={form.lid}>
                <meshStandardMaterial {...satin} roughness={0.32} />
              </mesh>
              <mesh geometry={form.bevel}>
                <meshStandardMaterial {...alloy} />
              </mesh>
              <mesh
                position-x={0.401}
                rotation-y={halfPi}
                scale={[0.845, 1, 1]}
              >
                <circleGeometry args={[0.649, 88]} />
                <meshStandardMaterial
                  map={maps.face}
                  metalness={0.36}
                  roughness={0.37}
                />
              </mesh>
            </>
          );
          return (
            <group key={side} rotation-y={side === 1 ? 0 : Math.PI}>
              <mesh geometry={form.sleeve}>
                <meshStandardMaterial {...satin} />
              </mesh>
              <mesh
                geometry={form.bottom}
                position={[1.377, 0.484, 0]}
                rotation-z={-0.15}
              >
                <meshStandardMaterial color={edge} />
              </mesh>
              <mesh
                geometry={form.neck}
                position={[1.394, 0.269, 0]}
                rotation-z={0.045}
              >
                <meshStandardMaterial color={shell} roughness={0.43} />
              </mesh>
              <group position={[1.113, -0.735, 0]} rotation-z={-0.18}>
                <mesh geometry={form.fork}>
                  <meshStandardMaterial {...satin} roughness={0.34} />
                </mesh>
                {[-1, 1].map((pin) => (
                  <group
                    key={pin}
                    position={[0.106, 0.193, 0.828 * pin]}
                    rotation-x={pin * 1.346}
                  >
                    <mesh>
                      <cylinderGeometry args={[0.093, 0.112, 0.094, 32]} />
                      <meshStandardMaterial color={edge} metalness={0.38} />
                    </mesh>
                    <mesh position-y={0.049}>
                      <cylinderGeometry args={[0.084, 0.09, 0.012, 32]} />
                      <meshStandardMaterial
                        color={metal}
                        metalness={0.7}
                        roughness={0.25}
                      />
                    </mesh>
                    <mesh position-y={0.056}>
                      <cylinderGeometry args={[0.065, 0.071, 0.013, 32]} />
                      <meshStandardMaterial
                        color={accent}
                        metalness={0.34}
                        roughness={0.32}
                      />
                    </mesh>
                  </group>
                ))}
                <mesh geometry={form.body}>
                  <meshStandardMaterial {...satin} />
                </mesh>
                <group
                  ref={(node) => {
                    pads.current[index] = node;
                  }}
                >
                  <mesh geometry={form.mount}>
                    <meshStandardMaterial {...satin} color={accent} />
                  </mesh>
                  <mesh geometry={form.foam}>
                    <meshStandardMaterial {...soft} />
                  </mesh>
                  <mesh geometry={form.stitch}>
                    <meshStandardMaterial
                      vertexColors
                      color={seam}
                      roughness={0.79}
                      bumpMap={maps.grain}
                      bumpScale={0.012}
                    />
                  </mesh>
                  <mesh
                    position-x={-0.328}
                    rotation-y={-halfPi}
                    scale={[0.845, 1, 1]}
                  >
                    <circleGeometry args={[0.522, 64]} />
                    <meshStandardMaterial
                      map={side === 1 ? maps.right : maps.left}
                      roughness={0.95}
                      metalness={0.14}
                    />
                  </mesh>
                </group>
                <mesh geometry={form.trim}>
                  <meshStandardMaterial {...alloy} />
                </mesh>
                {side === 1 && separation ? (
                  <Driver separation={separation}>{lid}</Driver>
                ) : (
                  lid
                )}
                <group position-x={-0.041}>
                  {side === 1 ? (
                    [0.21, 0.41, 0.61].map((a, i) => (
                      <group key={a} rotation-x={a}>
                        <mesh
                          geometry={form.button}
                          position-z={0.834 + 0.126 * Math.sin(a) ** 2}
                          scale-y={i === 1 ? 0.69 : 1}
                        >
                          <meshStandardMaterial
                            color={i === 1 ? metal : accent}
                            metalness={0.45}
                            roughness={0.35}
                          />
                        </mesh>
                      </group>
                    ))
                  ) : (
                    <group rotation-x={-0.45}>
                      <mesh geometry={form.port} position-z={-0.855}>
                        <meshStandardMaterial color="#0a080b" />
                      </mesh>
                      <mesh
                        geometry={form.port}
                        position-z={-0.865}
                        scale={[0.25, 0.63, 0.75]}
                      >
                        <meshStandardMaterial color={metal} />
                      </mesh>
                    </group>
                  )}
                </group>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}
