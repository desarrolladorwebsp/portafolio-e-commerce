import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

const tau = Math.PI * 2;
const rounded = (x: number, n: number) => Math.sign(x) * Math.abs(x) ** n;

// Rows travel along the form. The last vertex of each closed row has a
// separate UV for the fabric seam, but shares its normal with the first one.
function sweep(
  rows: number,
  sides: number,
  sample: (i: number, a: number) => number[],
) {
  const xyz: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    faces: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= sides; j++) {
      const [x, y, z, shade = 1] = sample(i, ((j % sides) * tau) / sides);
      xyz.push(x, y, z);
      colors.push(shade, shade, shade);
      uv.push(j / sides, i / rows);
      const k = i * (sides + 1) + j,
        next = k + sides + 1;
      if (i < rows && j < sides)
        faces.push(k, k + 1, next, next, k + 1, next + 1);
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  mesh.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  mesh.setAttribute("color", new Float32BufferAttribute(colors, 3));
  mesh.setIndex(faces);
  mesh.computeVertexNormals();
  const normals = mesh.getAttribute("normal");
  for (let i = 0; i <= rows; i++) {
    const k = i * (sides + 1);
    const v = new Vector3()
      .fromBufferAttribute(normals, k)
      .add(new Vector3().fromBufferAttribute(normals, k + sides))
      .normalize();
    normals.setXYZ(k, v.x, v.y, v.z);
    normals.setXYZ(k + sides, v.x, v.y, v.z);
  }
  return mesh;
}

// Section through an earcup, in axial order, with baked contact occlusion.
// Until the last seam the foam is compressed at the hard plastic carrier.
type Profile = [depth: number, radius: number, shade?: number][];
function lathe(profile: Profile, soft = false) {
  return sweep(profile.length - 1, soft ? 192 : 88, (i, a) => {
    let [x, r, shade = 1] = profile[i];
    if (soft) {
      const edge = Math.min(1, Math.max(0, (x + 0.57) * 3.4));
      const crease = Math.pow(
        0.5 +
          0.5 *
            Math.cos(37 * a + 1.6 * Math.sin(9 * a) + Math.sin(64 * a) + x * 4),
        4,
      );
      const fold =
        crease *
        (0.48 + 0.28 * Math.cos(13 * a) + 0.24 * Math.sin(23 * a)) *
        edge;
      r -= 0.013 * fold;
      x += 0.005 * fold + 0.002 * Math.sin(11 * a);
      shade *= 1 - 0.34 * fold;
    }
    return [x, r * Math.cos(a), r * 0.845 * Math.sin(a), shade];
  });
}

// The leather cushion and the split shell follow the same elliptical spine.
// A superellipse gives the band broad faces with rolled edges.
function band(
  from: number,
  to: number,
  radius: number,
  halfHeight: number,
  halfWidth: number,
  soft = false,
) {
  const steps = Math.max(4, Math.ceil(34 * (to - from)));
  return sweep(steps, 32, (i, b) => {
    const a = from + ((to - from) * i) / steps;
    const d = Math.min(i, steps - i);
    const bevel = soft
      ? Math.min(1, 0.46 + d * 0.18)
      : Math.min(1, 0.91 + d * 0.09);
    const r =
      radius + halfHeight * bevel * rounded(Math.cos(b), soft ? 0.77 : 0.49);
    const z = halfWidth * bevel * rounded(Math.sin(b), soft ? 0.75 : 0.49);
    return [
      r * Math.sin(a),
      0.255 + (r + 0.105) * Math.cos(a),
      z,
      (soft ? 0.67 + (0.33 * Math.abs(z)) / halfWidth : 1) *
        (0.7 + 0.3 * Math.min(1, d)),
    ];
  });
}

// A fork wraps the crown of the cup and seats on the two pivot pins.
function fork() {
  return sweep(60, 20, (i, b) => {
    const a = (i / 60 - 0.5) * 2.76;
    const edge = 1 - 0.24 * Math.pow(Math.sin(a), 4);
    const x = 0.106 + 0.096 * edge * rounded(Math.cos(b), 0.52);
    const r = 1.004 + 0.048 * rounded(Math.sin(b), 0.57);
    return [
      x,
      r * Math.cos(a),
      r * 0.854 * Math.sin(a),
      0.86 + 0.14 * Math.sin(b),
    ];
  });
}

export function makeHousing() {
  return {
    bridge: band(-1.24, 1.24, 1.398, 0.084, 0.294),
    lining: band(-1.205, 1.205, 1.282, 0.098, 0.272, true),
    slider: band(1.18, 1.551, 1.395, 0.054, 0.207),
    keeper: band(1.232, 1.271, 1.398, 0.086, 0.296),
    joint: band(1.267, 1.286, 1.395, 0.078, 0.277),
    sleeve: band(1.413, 1.565, 1.393, 0.086, 0.255),
    fork: fork(),
    // Axial dimensions keep an actual cavity behind the removable cover.
    body: lathe([
      [-0.195, 0, 0.24],
      [-0.195, 0.88, 0.35],
      [-0.166, 0.94, 0.48],
      [-0.14, 0.971, 0.84],
      [-0.12, 0.983],
      [0.04, 0.984],
      [0.115, 0.967],
      [0.19, 0.922],
      [0.224, 0.872],
      [0.23, 0.833, 0.85],
      [0.215, 0.793, 0.56],
      [0.178, 0.78, 0.22],
      [-0.078, 0.78, 0.12],
      [-0.087, 0, 0.12],
    ]),
    mount: lathe([
      [-0.24, 0.4, 0.2],
      [-0.24, 0.91, 0.45],
      [-0.22, 0.97, 0.82],
      [-0.205, 0.991],
      [-0.176, 0.991],
      [-0.159, 0.967, 0.4],
      [-0.157, 0.85, 0.2],
    ]),
    foam: lathe(
      [
        [-0.276, 0.465, 0.12],
        [-0.37, 0.463, 0.23],
        [-0.48, 0.465, 0.54],
        [-0.554, 0.48, 0.78],
        [-0.606, 0.525, 0.96],
        [-0.642, 0.606],
        [-0.651, 0.687],
        [-0.642, 0.763],
        [-0.614, 0.835],
        [-0.572, 0.899],
        [-0.521, 0.95],
        [-0.477, 0.979],
        [-0.453, 0.987],
        [-0.444, 0.982, 0.5],
        [-0.435, 0.992],
        [-0.406, 1],
        [-0.357, 1.004],
        [-0.299, 0.996, 0.86],
        [-0.263, 0.981, 0.71],
        [-0.24, 0.954, 0.5],
        [-0.217, 0.905, 0.25],
        [-0.2, 0.466, 0.25],
      ],
      true,
    ),
    stitch: lathe([
      [-0.456, 0.986, 0.55],
      [-0.45, 0.99],
      [-0.446, 0.991],
      [-0.44, 0.99],
      [-0.436, 0.986, 0.38],
    ]),
    trim: lathe([
      [0.193, 0.78, 0.3],
      [0.216, 0.835],
      [0.24, 0.83],
      [0.245, 0.815],
      [0.245, 0.795, 0.45],
      [0.223, 0.787, 0.36],
    ]),
    lid: lathe([
      [0.21, 0, 0.23],
      [0.21, 0.745, 0.42],
      [0.224, 0.772, 0.6],
      [0.262, 0.79],
      [0.309, 0.785],
      [0.354, 0.755],
      [0.38, 0.711],
      [0.394, 0.668],
      [0.397, 0.649, 0.64],
      [0.395, 0, 0.43],
    ]),
    bevel: lathe([
      [0.385, 0.667, 0.35],
      [0.393, 0.677],
      [0.403, 0.659],
      [0.404, 0.647],
      [0.398, 0.641, 0.55],
    ]),
  };
}
