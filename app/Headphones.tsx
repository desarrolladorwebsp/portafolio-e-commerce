import { useMemo } from "react";
import { CatmullRomCurve3, Vector3 } from "three";

function Band({
  radius,
  thickness,
  color,
  angle,
}: {
  radius: number;
  thickness: number;
  color: string;
  angle: number;
}) {
  const curve = useMemo(
    () =>
      new CatmullRomCurve3(
        Array.from({ length: 49 }, (_, i) => {
          const a = (i / 24 - 1) * angle;
          return new Vector3(
            Math.sin(a) * radius,
            Math.cos(a) * radius + 0.32,
            0,
          );
        }),
      ),
    [angle, radius],
  );
  return (
    <mesh scale={[1, 1, 2.8]}>
      <tubeGeometry args={[curve, 90, thickness, 20, false]} />
      <meshStandardMaterial color={color} roughness={0.48} />
    </mesh>
  );
}
export function Headphones({ pink }: { pink: boolean }) {
  const shell = pink ? "#d77b91" : "#23232b",
    pad = pink ? "#e8a0a7" : "#2d2b31",
    trim = pink ? "#b87483" : "#151419";
  return (
    <group position={[0, 0.08, 0]} rotation={[0, -0.23, 0.12]}>
      <Band color={shell} radius={1.39} thickness={0.116} angle={1.93} />
      <Band color={pad} radius={1.27} thickness={0.105} angle={1.21} />
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[1.18 * side, -0.73, 0]}
          rotation={[0, 0, -0.18 * side]}
        >
          <mesh position={[0.17 * side, 0.49, 0]} scale={[0.148, 0.56, 0.234]}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshStandardMaterial color={trim} metalness={0.38} />
          </mesh>
          <group rotation={[0, 0, Math.PI / 2]} scale={[1.12, 1, 1]}>
            <mesh scale={[0.85, 0.35, 0.83]}>
              <sphereGeometry args={[1, 64, 48]} />
              <meshStandardMaterial color={shell} roughness={0.4} />
            </mesh>
            <mesh position={[0, -side * 0.23, 0]}>
              <cylinderGeometry args={[0.653, 0.653, 0.16, 80]} />
              <meshStandardMaterial
                color={trim}
                metalness={0.45}
                roughness={0.41}
              />
            </mesh>
            <mesh position={[0, -side * 0.31, 0]} scale={[0.63, 0.084, 0.63]}>
              <sphereGeometry args={[1, 64, 40]} />
              <meshStandardMaterial
                color={shell}
                metalness={0.28}
                roughness={0.39}
              />
            </mesh>
            <mesh
              position={[0, -side * 0.39, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[0.618, 0.012, 10, 72]} />
              <meshStandardMaterial
                color={pink ? "#ffb5be" : "#585764"}
                roughness={0.22}
                metalness={0.66}
              />
            </mesh>
            {[-1, 0, 1].map((k) => (
              <mesh
                key={k}
                position={[0.09 * k, -side * 0.389, 0.063 * k]}
                rotation={[Math.PI / 2, 0, 0.6]}
                scale={[0.022, 0.097, 0.012]}
              >
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial
                  color={pink ? "#ffcdd3" : "#92919a"}
                  roughness={0.24}
                  metalness={0.48}
                />
              </mesh>
            ))}
            <mesh position={[0, side * 0.225, 0]}>
              <cylinderGeometry args={[0.69, 0.69, 0.11, 64]} />
              <meshStandardMaterial color={trim} />
            </mesh>
            <mesh position={[0, side * 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.565, 0.219, 36, 80]} />
              <meshStandardMaterial color={pad} roughness={0.58} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
