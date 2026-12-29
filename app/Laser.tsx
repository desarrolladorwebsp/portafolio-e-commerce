import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh, type Material } from "three";
import { Glasses } from "./Models";
import { LightStage, initialSignals } from "./LightStage";
import { smooth } from "./sequence";

// One screen-space cut for every material, including the mirrored visor.
// Derivatives keep the line width stable across sizes and device pixel ratios.
const wire = `
 float dist=gl_FragCoord.x-cut;
 vec3 grid=bodyP*vec3(6.,7.,6.);
 vec3 gridDist=abs(fract(grid-.5)-.5)/max(fwidth(grid),vec3(.0001));
 float line=1.-smoothstep(.1,1.2,min(gridDist.x,min(gridDist.y,gridDist.z)));
 vec3 ink=vec3(.15,1.,.78);
 vec3 meshCol=ink*(.14+line*.86);
 gl_FragColor.rgb=mix(meshCol,gl_FragColor.rgb,smoothstep(-1.,1.,dist))+ink*exp(-abs(dist)*.08)+vec3(.9)*exp(-abs(dist)*.45);
}`;

export function Laser({ replay }: { replay: number }) {
  const model = useRef<Group>(null);
  const signals = useRef(initialSignals());
  const cut = useRef({ value: 0 });
  useLayoutEffect(() => {
    model.current!.traverse((obj) => {
      if (!(obj instanceof Mesh) || Array.isArray(obj.material)) return;
      const material: Material = obj.material;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.cut = cut.current;
        shader.vertexShader =
          "varying vec3 bodyP;\n" +
          shader.vertexShader.replace(
            /void main\s*\(\s*\)\s*\{/,
            "void main(){bodyP=position;",
          );
        shader.fragmentShader =
          "uniform float cut; varying vec3 bodyP;\n" +
          shader.fragmentShader.replace(/}\s*$/, wire);
      };
      obj.material.needsUpdate = true;
    });
  }, [cut]);
  useLayoutEffect(() => {
    signals.current.time = 0;
  }, [replay]);
  useFrame(({ gl, invalidate }, delta) => {
    const s = signals.current;
    s.time += Math.min(0.05, delta);
    s.scan = 1.05 - 1.1 * smooth(0.15, 1.55, s.time);
    cut.current.value = gl.domElement.width * s.scan;
    if (s.time < 1.55) invalidate();
  }, -1);
  return (
    <>
      <group ref={model}>
        <Glasses tint="#31efd6" />
      </group>
      <LightStage effect="SCAN" signals={signals} screen />
    </>
  );
}
