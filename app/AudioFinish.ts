import {
  CanvasTexture,
  DataTexture,
  RepeatWrapping,
  LinearFilter,
  LinearMipMapLinearFilter,
  SRGBColorSpace,
} from "three";

// Deterministic microtexture, mipmapped so it softens naturally at a distance.
export function grain() {
  const data = new Uint8Array(128 * 128 * 4);
  let seed = 237;
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = 179 + (seed % 64);
    data.set([v, v, v, 255], i);
  }
  const map = new DataTexture(data, 128, 128);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipMapLinearFilter;
  map.generateMipmaps = true;
  map.repeat.set(5, 1.5);
  map.needsUpdate = true;
  return map;
}

function printed(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(256, 256);
  draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function grille(pink: boolean, side: string) {
  return printed((ctx) => {
    const fabric = ctx.createRadialGradient(0, -16, 20, 0, 0, 245);
    fabric.addColorStop(0, pink ? "#914d62" : "#25242d");
    fabric.addColorStop(1, pink ? "#371020" : "#040307");
    ctx.fillStyle = fabric;
    ctx.fillRect(-256, -256, 512, 512);
    ctx.fillStyle = pink ? "#e9a9b8" : "#55535e";
    ctx.font = "500 148px Arial";
    ctx.textAlign = "center";
    ctx.fillText(side, 0, 54);
    ctx.fillStyle = "rgba(5,0,10,.64)";
    for (let y = -256; y < 256; y += 8)
      for (let x = -256; x < 256; x += 8)
        ctx.fillRect(x + ((y / 8) % 2) * 3, y, 5, 4);
  });
}

export function face(pink: boolean) {
  return printed((ctx) => {
    const light = ctx.createLinearGradient(-200, -210, 140, 240);
    light.addColorStop(0, pink ? "#f7a9a8" : "#42434b");
    light.addColorStop(0.52, pink ? "#dc7988" : "#1f2026");
    light.addColorStop(1, pink ? "#ad5067" : "#16171f");
    ctx.fillStyle = light;
    ctx.fillRect(-256, -256, 512, 512);
    for (let i = 6; i < 256; i += 2) {
      ctx.strokeStyle = i % 4 ? "rgba(0,0,0,.12)" : "rgba(255,255,255,.058)";
      ctx.beginPath();
      ctx.arc(0, 0, i, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.scale(1, 0.82);
    ctx.transform(1, 0, -0.21, 1, 0, 0);
    ctx.font = "italic 1000 66px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = pink ? "#ffe0c1" : "#aaadbf";
    ctx.fillText("VYRA", 0, 23);
    ctx.restore();
    // Recessed microphone array on the face plate.
    for (let i = -9; i <= 9; i++) {
      ctx.save();
      ctx.rotate(0.039 * i);
      ctx.fillStyle = pink ? "#ffbeab" : "#515062";
      ctx.fillRect(-2.3, -219, 4.6, 12);
      ctx.fillStyle = pink ? "#6b2433" : "#08080a";
      ctx.fillRect(-2.3, -220, 4.6, 11);
      ctx.restore();
    }
  });
}
