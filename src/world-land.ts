// Coordinates and the walking surface are independent of the renderer.
export const SPAWN = { x: 0, z: 25 };
export const SITES = [
  { x: 5.2, z: -3, name: 'Paso del Río' },
  { x: -30, z: -24, name: 'Mirador del Cóndor' },
  { x: 24, z: -24, name: 'Gruta de los Ecos' },
];

export const sat = (a: number) => Math.min(1, Math.max(0, a));
export function smooth(a: number, b: number, v: number) {
  const t = sat((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export function random(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x: number, z: number) {
  const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export const riverX = (z: number) => 5 + 6.2 * Math.sin(z * .066 + .3) + .1 * z + 1.2 * Math.sin(z * .119 + .5);
export const riverW = (z: number) => 2.5 + .42 * Math.sin(z * .14) + .3 * Math.cos(z * .21);
export const waterY = (z: number) => .14 - z * .008;
export const riverEdge = (x: number, z: number) => Math.abs(x - riverX(z)) - riverW(z);
export function ground(x: number, z: number) {
  const ridge = 9.5 * Math.exp(-(((x + 33) / 16) ** 2 + ((z + 26) / 21) ** 2));
  const foothills = 3.8 * smooth(29, 55, Math.abs(x)) + 2.5 * smooth(31, 54, -z);
  const grassland = 1.38 + .42 * Math.sin(.104 * x + .039 * z)
    + .47 * Math.sin(.125 * z - .08 * x) + .82 * noise(x * .06, z * .07)
    + .13 * noise(x * .29, z * .29) + ridge + foothills;
  const d = riverEdge(x, z), wy = waterY(z);
  if (d < 0) return wy - .82 + 1.02 * smooth(-1.35, 0, d);
  return mix(wy + .2, grassland, smooth(0, 4.65, d));
}

export const bridgeZ = -3, bridgeHalf = 5.65, bridgeX = riverX(bridgeZ);
export const onBridge = (x: number, z: number) => Math.abs(x - bridgeX) <= bridgeHalf && Math.abs(z - bridgeZ) < 1.23;
export function bridgeY(x: number) {
  const u = sat((x - bridgeX + bridgeHalf) / (2 * bridgeHalf));
  return mix(ground(bridgeX - bridgeHalf, bridgeZ), ground(bridgeX + bridgeHalf, bridgeZ), u)
    + .11 + .42 * Math.sin(Math.PI * u);
}
export const height = (x: number, z: number) => onBridge(x, z) ? Math.max(ground(x, z), bridgeY(x)) : ground(x, z);

type Point = [number, number];
// Gently rounded trail junctions (each path is sampled from a centripetal-like cubic).
const itineraries: Point[][] = [
  [[.5, 37], [0, 25], [-1.4, 17], [-2.7, 10.1], [-2.4, 4], [-1.1, -2.4],
    [1.4, -3], [9.4, -3], [13.1, -3.2], [15.9, -6.5], [17.6, -12], [21.4, -15.1], [24, -19.3], [24, -26]],
  [[-2.7, 10.1], [-7.3, 8.3], [-11.2, 4], [-13, -.2], [-17.2, -3.2], [-21.2, -6.1],
    [-22.8, -11.2], [-24.3, -16.8], [-28, -19.7], [-30, -24]],
];
const segments: number[][] = [];
for (const points of itineraries) {
  let prev = points[0];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i];
    const c = points[i + 1], d = points[Math.min(i + 2, points.length - 1)];
    for (let j = 1; j <= 4; j++) {
      const u = j / 4, u2 = u * u, u3 = u2 * u;
      const p = [0, 1].map(k => .5 * (2 * b[k] + (-a[k] + c[k]) * u +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * u3)) as Point;
      const dx = p[0] - prev[0], dz = p[1] - prev[1];
      segments.push([prev[0], prev[1], dx, dz, 1 / (dx * dx + dz * dz)]);
      prev = p;
    }
  }
}
export function trail(x: number, z: number) {
  let best = 1e5;
  for (const [px, pz, dx, dz, inv] of segments) {
    const t = sat(((x - px) * dx + (z - pz) * dz) * inv);
    best = Math.min(best, (x - px - t * dx) ** 2 + (z - pz - t * dz) ** 2);
  }
  return Math.sqrt(best);
}
export const caveZone = (x: number, z: number) => Math.abs(x - 24) < 7.8 && z < -17.3 && z > -32.5;
export function inBounds(x: number, z: number) {
  return Math.abs(x) < 45 && z < 40 && z > -44 && (x / 55) ** 4 + ((z + 2) / 54) ** 4 < 1;
}
export function terrainPassable(x: number, z: number) {
  if (!inBounds(x, z)) return false;
  if (!onBridge(x, z) && riverEdge(x, z) < -.12) return false;
  if (Math.abs(x - 24) < 6.9 && z < -18.3 && z > -30.9) {
    // Both sides and the far rock wall of the grotto are solid; the nave is open.
    if (Math.abs(x - 24) > 2.55 || z < -27.3) return false;
  }
  return true;
}
