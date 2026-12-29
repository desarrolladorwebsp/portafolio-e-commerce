import { type RefObject, useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  DoubleSide,
  Shape,
  Path,
  ExtrudeGeometry,
  CanvasTexture,
  SRGBColorSpace,
} from "three";
import { smooth } from "./sequence";

// Every dimension uses the cup's local X axis. At rest the membrane, coil,
// magnet and retaining ring nest between the baffle and the back cover.
function diaphragm() {
  const vertices: number[] = [],
    indices: number[] = [];
  const segments = 192;
  for (let j = 0; j < segments; j++) {
    const angle = (j * 2 * Math.PI) / segments;
    const fold = Math.sin(angle * 48) * 0.014;
    const y = Math.cos(angle),
      z = Math.sin(angle);
    vertices.push(
      0.014,
      y * 0.16,
      z * 0.16,
      0.005 + fold,
      y * 0.38,
      z * 0.38,
      0.018,
      y * 0.482,
      z * 0.482,
    );
    const k = j * 3,
      next = ((j + 1) % segments) * 3;
    for (let n = 0; n < 2; n++)
      indices.push(
        k + n,
        k + n + 1,
        next + n,
        next + n,
        k + n + 1,
        next + n + 1,
      );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Fine perforations, screw seats and copper contact pads on the backplate.
// Painting the fixed plate keeps this detail to a single draw call.
function baffle() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(192, 192);
  const seat = ctx.createRadialGradient(0, 0, 38, 0, 0, 192);
  seat.addColorStop(0, "#351e29");
  seat.addColorStop(0.58, "#492836");
  seat.addColorStop(0.86, "#211424");
  seat.addColorStop(1, "#09070f");
  ctx.fillStyle = seat;
  ctx.fillRect(-192, -192, 384, 384);
  for (let i = 1; i <= 20; i++) {
    ctx.fillStyle = i < 15 ? "#604250" : "#402b39";
    const count = i * 5;
    for (let j = 0; j < count; j++) {
      const a = (j * 2 * Math.PI) / count;
      ctx.beginPath();
      ctx.arc(i * 9 * Math.cos(a), i * 9 * Math.sin(a), 3.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = "#9d5b43";
  ctx.lineWidth = 4;
  for (const radius of [42, 142, 157]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let j = 0; j < 6; j++) {
    ctx.rotate(Math.PI / 3);
    ctx.fillStyle = "#df9f7a";
    ctx.beginPath();
    ctx.arc(0, 149, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#150e18";
    ctx.fillRect(-6, 148, 12, 3);
    ctx.fillRect(-1, 143, 3, 12);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function retainer() {
  const ring = new Shape();
  ring.absarc(0, 0, 0.606, 0, 2 * Math.PI, false);
  const center = new Path();
  center.absarc(0, 0, 0.441, 0, 2 * Math.PI, true);
  ring.holes.push(center);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      hole = new Path();
    hole.absarc(
      0.526 * Math.cos(a),
      0.526 * Math.sin(a),
      i % 4 === 0 ? 0.022 : 0.042,
      0,
      Math.PI * 2,
      true,
    );
    ring.holes.push(hole);
  }
  return new ExtrudeGeometry(ring, {
    curveSegments: 8,
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
}

// Use a single surface for the copper turns to avoid a draw call per winding.
function winding() {
  const vertices: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= 36; i++) {
    const x = 0.066 * (i / 36 - 0.5),
      r = 0.327 - 0.005 * Math.cos((i * Math.PI) / 2);
    for (let j = 0; j < 64; j++) {
      const a = (j * Math.PI) / 32;
      vertices.push(x, r * Math.cos(a), r * Math.sin(a));
      const k = i * 64 + j,
        l = i * 64 + ((j + 1) % 64);
      if (i < 36) indices.push(k, l, k + 64, k + 64, l, l + 64);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const halfPi = Math.PI / 2;
const offsets = [0.68, 1.13, 1.62, 2.17, 2.84];

export function Driver({
  separation,
  children,
}: {
  separation: RefObject<number>;
  children: React.ReactNode;
}) {
  const stack = useRef<Group>(null);
  const { cone, ring, coil, plate } = useMemo(
    () => ({
      cone: diaphragm(),
      ring: retainer(),
      coil: winding(),
      plate: baffle(),
    }),
    [],
  );
  useEffect(
    () => () => {
      cone.dispose();
      ring.dispose();
      coil.dispose();
      plate.dispose();
    },
    [cone, ring, coil, plate],
  );
  useFrame(() => {
    const k = separation.current;
    stack.current!.children.forEach((layer, i) => {
      // The cap releases first. The same path in reverse seats the internals
      // before the cap locks. No piece changes size during the animation.
      const delay = (offsets.length - 1 - i) * 0.072;
      layer.position.x = offsets[i] * smooth(delay, 1, k);
      layer.visible = i === offsets.length - 1 || k > 0.001;
    });
  }, -1);
  return (
    <>
      <mesh position-x={-0.079} rotation-y={halfPi} scale={[0.845, 1, 1]}>
        <circleGeometry args={[0.774, 72]} />
        <meshStandardMaterial map={plate} roughness={0.59} metalness={0.17} />
      </mesh>
      <group ref={stack}>
        <group>
          <mesh position-x={-0.007} rotation-y={halfPi}>
            <torusGeometry args={[0.478, 0.038, 12, 72]} />
            <meshStandardMaterial
              color="#362432"
              metalness={0.43}
              roughness={0.28}
            />
          </mesh>
          <mesh geometry={cone}>
            <meshStandardMaterial
              color="#e79563"
              metalness={0.6}
              roughness={0.3}
              side={DoubleSide}
            />
          </mesh>
          <mesh scale={[0.065, 0.172, 0.172]} position-x={0.008}>
            <sphereGeometry args={[1, 32, 16]} />
            <meshStandardMaterial
              color="#ffce88"
              metalness={0.61}
              roughness={0.26}
            />
          </mesh>
        </group>
        <group>
          <mesh geometry={coil} position-x={0.06}>
            <meshStandardMaterial
              color="#ed7931"
              metalness={0.54}
              roughness={0.28}
              side={DoubleSide}
            />
          </mesh>
          <mesh position-x={0.06} rotation-z={halfPi}>
            <cylinderGeometry args={[0.32, 0.32, 0.071, 72, 1, true]} />
            <meshStandardMaterial
              color="#893415"
              metalness={0.35}
              roughness={0.38}
              side={DoubleSide}
            />
          </mesh>
          <mesh rotation-y={halfPi} position-x={0.091}>
            <torusGeometry args={[0.321, 0.012, 8, 64]} />
            <meshStandardMaterial
              color="#ffbe6a"
              metalness={0.46}
              roughness={0.32}
            />
          </mesh>
        </group>
        <group>
          <mesh position-x={0.139} rotation-z={halfPi}>
            <cylinderGeometry args={[0.414, 0.407, 0.064, 72]} />
            <meshStandardMaterial
              color="#402736"
              metalness={0.54}
              roughness={0.32}
            />
          </mesh>
          <mesh rotation-y={halfPi} position-x={0.161}>
            <torusGeometry args={[0.38, 0.026, 12, 72]} />
            <meshStandardMaterial
              color="#fbac63"
              metalness={0.57}
              roughness={0.28}
            />
          </mesh>
          <mesh position-x={0.17} rotation-z={halfPi}>
            <cylinderGeometry args={[0.32, 0.303, 0.023, 72]} />
            <meshStandardMaterial
              color="#c7815a"
              metalness={0.42}
              roughness={0.28}
            />
          </mesh>
          <mesh rotation-y={halfPi} position-x={0.184}>
            <ringGeometry args={[0.033, 0.104, 48]} />
            <meshStandardMaterial color="#452434" metalness={0.35} />
          </mesh>
        </group>
        <group>
          <mesh position-x={0.166} rotation-y={halfPi} geometry={ring}>
            <meshStandardMaterial
              color="#ffb98c"
              metalness={0.56}
              roughness={0.33}
            />
          </mesh>
          <mesh position-x={0.18} rotation-y={halfPi}>
            <torusGeometry args={[0.606, 0.018, 8, 72]} />
            <meshStandardMaterial color="#752b41" roughness={0.41} />
          </mesh>
        </group>
        <group>{children}</group>
      </group>
    </>
  );
}
