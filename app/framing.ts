import {
  Group,
  MathUtils,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
} from "three";

// Every point must satisfy |s*x + dx| <= (distance - s*z) * tan(fovX/2).
// Apply the four half-planes to the actual rotated surfaces, including the
// moving driver, rather than the much larger corners of an axis-aligned box.
export class ProductFrame {
  private scale = 0;
  private x = 0;
  private y = 0;
  private tx = 0;
  private ty = 0;
  private left = 0;
  private right = 0;
  private top = 0;
  private bottom = 0;
  private include = (node: Object3D) => {
    if (!(node instanceof Mesh) || node.userData.backdrop) return;
    const { array, itemSize } = node.geometry.attributes.position;
    const m = node.matrixWorld.elements;
    let { left, right, top, bottom } = this;
    for (let i = 0; i < array.length; i += itemSize) {
      const a = array[i],
        b = array[i + 1],
        c = array[i + 2];
      const x = m[0] * a + m[4] * b + m[8] * c + m[12];
      const y = m[1] * a + m[5] * b + m[9] * c + m[13];
      const z = m[2] * a + m[6] * b + m[10] * c + m[14];
      left = Math.max(left, z * this.tx - x);
      right = Math.max(right, z * this.tx + x);
      top = Math.max(top, z * this.ty + y);
      bottom = Math.max(bottom, z * this.ty - y);
    }
    this.left = left;
    this.right = right;
    this.top = top;
    this.bottom = bottom;
  };

  // The viewer's perspective camera is centered on +Z, looking at the origin.
  fit(
    group: Group,
    camera: PerspectiveCamera,
    width: number,
    height: number,
    requested: number,
    zoom: number,
    lift: number,
    delta: number,
    instant: boolean,
  ) {
    if (width < 1 || height < 1) return false;
    const pad = Math.min(14, width * 0.1, height * 0.1);
    this.tx = (1 - (2 * pad) / width) / camera.projectionMatrix.elements[0];
    this.ty = (1 - (2 * pad) / height) / camera.projectionMatrix.elements[5];
    const halfW = camera.position.z * this.tx,
      halfH = camera.position.z * this.ty;
    group.scale.setScalar(1);
    group.position.set(0, 0, 0);
    group.updateMatrixWorld(true);
    this.left = this.right = this.top = this.bottom = 0;
    group.traverseVisible(this.include);
    const limit = Math.min(
      (2 * halfW) / (this.left + this.right),
      (2 * halfH) / (this.top + this.bottom),
    );
    if (!Number.isFinite(limit)) return false;
    const base = Math.min(requested, limit * 0.89);
    const target =
      zoom > 0
        ? MathUtils.lerp(base, Math.min(limit, base * 1.45), zoom / 3)
        : base * (1 + zoom * 0.15);
    const ease = (v: number, t: number) =>
      instant || !this.scale ? t : MathUtils.damp(v, t, 13, delta);
    // Clamp immediately when space shrinks. Ease back out of a tight angle.
    const s = Math.min(limit, ease(this.scale, target));
    const dx = (this.left - this.right) * s * 0.5;
    const dy = (this.bottom - this.top) * s * 0.5;
    this.x = MathUtils.clamp(
      ease(this.x, dx),
      s * this.left - halfW,
      halfW - s * this.right,
    );
    this.y = MathUtils.clamp(
      ease(this.y, dy + lift),
      s * this.bottom - halfH,
      halfH - s * this.top,
    );
    this.scale = s;
    group.scale.setScalar(s);
    group.position.set(this.x, this.y, 0);
    return (
      Math.abs(s - target) +
        Math.abs(dx - this.x) +
        Math.abs(
          MathUtils.clamp(
            dy + lift,
            s * this.bottom - halfH,
            halfH - s * this.top,
          ) - this.y,
        ) >
      0.0005
    );
  }
}
