import * as THREE from 'three';

// All silhouettes and coat markings are authored here. The section tables are
// in metres, with Y up and the snout pointing down the negative Z axis.
type Row = number[];
type Point = [number, number, number];
type Paint = (x: number, y: number, z: number, angle: number, t: number) => THREE.Color;
const tau = Math.PI * 2;
const { sin, cos, abs, max, min, sqrt, atan2, acos, PI } = Math;
const clamp = (x: number, a = 0, b = 1) => max(a, min(b, x));
function ease(a: number, b: number, x: number) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const color = (hex: number) => new THREE.Color(hex);
const ginger = color(0xbf693b), caramel = color(0xdb8d52), copper = color(0xa34e30);
const honey = color(0xe5a46b), ivory = color(0xffeed4), flax = color(0xe7d1b3);
const russet = color(0x783c30), darkEar = color(0x66362e), earLight = color(0x995138);
const teal = color(0x126b6c), jade = color(0x348e86), deepTeal = color(0x104e55);
const brass = color(0xd19c49), brassLight = color(0xf4ca70);
const nose = color(0x352a2a), mouth = color(0x53322e), rose = color(0xc97f7c);
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, clamp(t));
const plain = (c: THREE.Color): Paint => () => c;

// Interpolate hand-cut cross sections. Limit overshoot so tiny end rings close
// cleanly, and the plane changes of the stop, brisket and hocks stay readable.
function rowAt(rows: Row[], t: number): Row {
  const p = clamp(t) * (rows.length - 1), i = min(rows.length - 2, Math.floor(p));
  const f = p - i, u = rows[i], v = rows[i + 1];
  const prev = rows[max(0, i - 1)], next = rows[min(rows.length - 1, i + 2)];
  return u.map((a, k) => {
    const b = v[k], m = (b - prev[k]) * .5, n = (next[k] - a) * .5;
    return clamp(a + f * (m + f * (3 * (b - a) - 2 * m - n + f * (2 * (a - b) + m + n))), min(a, b), max(a, b));
  });
}

function group(parent: THREE.Object3D, name: string, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function createToki(): {
  root: THREE.Group;
  animate: (elapsed: number, speed: number, airborne: boolean, bark: number) => void;
} {
  const root = new THREE.Group();
  root.name = 'Toki';
  const trunk = group(root, 'Ribcage');
  const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  const satin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .45, roughness: .38 });
  // Batch by moving part: fur pencils, eye glints and tabby shading cost no
  // additional draw calls on the limbs, and the character needs no textures.
  type Batch = { vertices: number[]; colors: number[]; indices: number[] };
  const batches = new Map<THREE.Object3D, Map<THREE.Material, Batch>>();
  function batch(part: THREE.Object3D, mat: THREE.Material) {
    let mats = batches.get(part);
    if (!mats) { mats = new Map(); batches.set(part, mats); }
    let b = mats.get(mat);
    if (!b) { b = { vertices: [], colors: [], indices: [] }; mats.set(mat, b); }
    return b;
  }
  function surface(part: THREE.Object3D, slices: number, sides: number,
    sample: (t: number, a: number) => Point, paint: Paint, mat = fur) {
    const b = batch(part, mat), base = b.vertices.length / 3;
    for (let j = 0; j <= slices; j++) for (let k = 0; k < sides; k++) {
      const t = j / slices, a = k * tau / sides, p = sample(t, a);
      const c = paint(p[0], p[1], p[2], a, t);
      b.vertices.push(...p); b.colors.push(c.r, c.g, c.b);
      if (j === slices) continue;
      const i = base + j * sides + k, n = base + j * sides + (k + 1) % sides;
      b.indices.push(i, n, i + sides, n, n + sides, i + sides);
    }
    // Closed, with a planar cap on each end (usually hidden in adjacent fur).
    for (let k = 1; k < sides - 1; k++) {
      b.indices.push(base, base + k + 1, base + k);
      const end = base + slices * sides;
      b.indices.push(end, end + k, end + k + 1);
    }
  }
  //  Z, half width, bottom, top, lateral offset.
  function lengthwise(part: THREE.Object3D, rows: Row[], paint: Paint, sides = 28, subdivisions = 3, mat = fur) {
    const rings = (rows.length - 1) * subdivisions;
    const levels = Array.from({ length: rings + 1 }, (_, i) => rowAt(rows, i / rings));
    surface(part, rings, sides, (t, a) => {
      const [z, w, low, high, dx = 0] = levels[Math.round(t * rings)];
      return [dx + w * cos(a), (low + high) / 2 + (high - low) / 2 * sin(a), z];
    }, paint, mat);
  }
  //  Y (descending), half width, half depth, Z and X centres.
  function downward(part: THREE.Object3D, rows: Row[], paint: Paint, sides = 24, subdivisions = 3) {
    const rings = (rows.length - 1) * subdivisions;
    const levels = Array.from({ length: rings + 1 }, (_, i) => rowAt(rows, i / rings));
    surface(part, rings, sides, (t, a) => {
      const [y, w, d, z = 0, x = 0] = levels[Math.round(t * rings)];
      return [x + w * cos(a), y, z + d * sin(a)];
    }, paint);
  }
  function ellipsoid(part: THREE.Object3D, at: Point, size: Point, shade: THREE.Color, mat = fur, sides = 16) {
    surface(part, 10, sides, (t, a) => {
      const lat = (t - .5) * PI, r = max(.001, cos(lat));
      return [at[0] + size[0] * r * cos(a), at[1] + size[1] * r * sin(a), at[2] + size[2] * sin(lat)];
    }, plain(shade), mat);
  }
  // Tapered strokes and fur points, following a spatial curve. The flattened
  // cross section gives a tuft a real ridge instead of a paper cut-out edge.
  function stroke(part: THREE.Object3D, points: Point[], widths: number[], shade: THREE.Color, flat = 1, mat = fur) {
    const rows = points.map((p, i) => [...p, widths[i]]);
    const count = (points.length - 1) * 3;
    const data = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count, p = rowAt(rows, t);
      const q = rowAt(rows, min(1, t + .001)), s = rowAt(rows, max(0, t - .001));
      const dir = new THREE.Vector3(q[0] - s[0], q[1] - s[1], q[2] - s[2]).normalize();
      const ref = abs(dir.x) < .85 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const u = ref.addScaledVector(dir, -ref.dot(dir)).normalize(), v = dir.clone().cross(u);
      return { p, u, v };
    });
    surface(part, count, 10, (t, a) => {
      const { p, u, v } = data[Math.round(t * count)];
      const w = p[3] * cos(a), h = p[3] * flat * sin(a);
      return [p[0] + u.x * w + v.x * h, p[1] + u.y * w + v.y * h, p[2] + u.z * w + v.z * h];
    }, plain(shade), mat);
  }

  // Deep brisket, rising tuck, broad haunch, then a short sloping croup.
  lengthwise(trunk, [
    [-.56, .055, .65, .84], [-.50, .164, .49, .94], [-.35, .223, .425, 1.005],
    [-.17, .228, .45, 1.002], [.045, .195, .525, .969],
    [.22, .18, .567, .965], [.365, .201, .523, .985],
    [.478, .194, .535, .977], [.555, .154, .595, .923], [.617, .048, .725, .84],
  ], (x, y, z, a) => {
    const saddle = .36 * ease(.12, .91, sin(a)) + .15 * ease(.04, .47, z);
    const coat = mix(mix(ginger, caramel, .4 * (1 - saddle)), copper, saddle);
    const throat = ease(-.27, -.52, z) * ease(.205, .085, abs(x)) * ease(.89, .66, y);
    const belly = ease(.585, .44, y) * .34;
    return mix(coat, mix(flax, ivory, throat), max(belly, throat));
  }, 48, 4);
  downward(trunk, [
    [1.223, .111, .107, -.552], [1.152, .145, .148, -.526], [1.063, .154, .163, -.493],
    [.976, .181, .182, -.453], [.847, .207, .184, -.413],
    [.697, .179, .16, -.411], [.541, .109, .1, -.428], [.491, .02, .014, -.456],
  ], (x, y, _z, a) => {
    const edge = -.28 - .22 * ease(.94, .51, y) + .065 * sin(y * 31 + x * 17);
    return mix(mix(caramel, ginger, .5 + sin(a) * .4), mix(flax, ivory, .7), ease(edge + .08, edge - .07, sin(a)));
  }, 48, 4);
  for (const s of [-1, 1]) {
    stroke(trunk, [[s * .139, .958, -.54], [s * .165, .886, -.534], [s * .173, .825, -.478]],
      [.017, .032, .001], flax, .51);
    stroke(trunk, [[s * .113, .866, -.554], [s * .127, .758, -.541], [s * .134, .702, -.508]],
      [.018, .029, .001], ivory, .58);
  }

  const head = group(trunk, 'Face', 0, 1.135, -.532);
  lengthwise(head, [
    [-.365, .054, -.017, .054], [-.329, .083, -.028, .077],
    [-.267, .104, -.047, .087], [-.214, .116, -.062, .107],
    [-.175, .144, -.096, .172], [-.118, .177, -.119, .222],
    [-.041, .196, -.133, .258], [.041, .196, -.125, .271],
    [.112, .174, -.10, .25], [.169, .129, -.044, .202], [.207, .038, .034, .131],
  ], (x, y, z, a) => {
    const top = sin(a);
    const face = mix(mix(caramel, ginger, .23 + .51 * ease(-.02, .22, y)), honey, .46 * ease(.08, -.02, y));
    // The white muzzle flows into a narrow, slightly irregular blaze and stops
    // just shy of the crown. Vertex paint follows the surface around the stop.
    const lip = ease(-.161, -.25, z + .039 * top + .011 * cos(2 * a));
    const w = (.022 + .025 * ease(-.12, -.245, z) + .005 * sin(z * 26)) * (1 - ease(.022, .11, z));
    const stripe = ease(w + .006, max(0, w - .005), abs(x - .003 * sin(z * 28))) *
      ease(.23, .73, top) * (1 - ease(.077, .108, z));
    const chin = ease(-.042, -.107, y) * ease(.08, -.09, z);
    return mix(face, mix(flax, ivory, .68 + .26 * top), max(lip, stripe, chin));
  }, 72, 5);
  // Velvet, rounded-triangle nose, including the little central cleft.
  lengthwise(head, [
    [-.394, .032, .027, .058], [-.388, .061, .016, .075], [-.375, .074, .008, .083],
    [-.351, .072, .011, .082], [-.337, .046, .022, .067],
  ], (_x, _y, _z, a) => mix(nose, color(0x51413a), .36 * max(0, sin(a))), 28, 3, satin);
  for (const s of [-1, 1]) {
    ellipsoid(head, [s * .038, .054, -.391], [.014, .008, .004], color(0x211c1c), fur);
    // A soft cheek feather leading into the ruff.
    stroke(head, [[s * .157, -.011, -.074], [s * .182, -.035, -.006], [s * .194, -.062, .062]],
      [.019, .027, .001], caramel, .6);
  }
  const jaw = group(head, 'Lower jaw', 0, -.043, -.157);
  lengthwise(jaw, [
    [-.198, .039, -.002, .019], [-.176, .066, -.018, .024], [-.112, .081, -.032, .02],
    [-.046, .097, -.046, .018], [.018, .094, -.046, .028], [.062, .064, -.029, .034],
  ], (_x, _y, _z, a) => mix(flax, mouth, ease(.34, .7, sin(a))), 32);
  const tongue = group(jaw, 'Tongue');
  ellipsoid(tongue, [0, .018, -.126], [.053, .012, .075], rose);
  stroke(tongue, [[0, .031, -.121], [.001, .03, -.145], [0, .027, -.167]],
    [.001, .002, .0005], color(0xb76f72));

  const eyes: THREE.Group[] = [], ears: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const eye = group(head, s < 0 ? 'Left eye' : 'Right eye', s * .148, .105, -.161);
    eye.rotation.y = s * 2.40; eyes.push(eye);
    ellipsoid(eye, [0, 0, .002], [.049, .041, .02], color(0x633e31));
    ellipsoid(eye, [0, .001, .009], [.044, .0355, .020], color(0x292527), satin);
    ellipsoid(eye, [s * .004, .0005, .024], [.025, .029, .009], color(0x93603c), satin);
    ellipsoid(eye, [s * .006, .002, .03], [.018, .024, .006], color(0x272126), satin);
    ellipsoid(eye, [-.007, .012, .035], [.008, .0085, .003], color(0xfff7dc), satin, 12);
    ellipsoid(eye, [.009, -.012, .036], [.0035, .0035, .001], color(0xf7cb9e), satin, 10);
    stroke(head, [[s * .105, .159, -.155], [s * .132, .167, -.145], [s * .155, .159, -.127]],
      [.004, .012, .002], honey, .65);
    for (const [px, py, pz] of [[.088, .003, -.308], [.094, -.008, -.282], [.098, .017, -.281]]) {
      ellipsoid(head, [s * px, py, pz], [.0034, .0034, .004], color(0xc39876), fur, 8);
    }
    const ear = group(head, 'Floppy ear', s * .141, .197, .038);
    ears.push(ear);
    downward(ear, [
      [.028, .022, .029, .014, 0], [.012, .053, .067, .009, s * .019],
      [-.037, .064, .096, -.003, s * .047], [-.098, .052, .101, -.004, s * .071],
      [-.162, .039, .083, .009, s * .087], [-.218, .026, .052, .035, s * .087],
      [-.249, .012, .023, .054, s * .079], [-.258, .003, .005, .059, s * .072],
    ], (_x, _y, _z, a, t) => {
      const lit = (cos(a) * s + 1) * .5;
      const fold = .29 * ease(-.15, -.89, sin(a)) * sin(t * PI);
      return mix(mix(darkEar, earLight, .22 + .36 * lit), russet, fold + .45 * t);
    }, 28);
  }

  // Bias-cut neckerchief with a pointed hanging panel, a piped hem, and a
  // hammered brass slide. The back-facing knot reads from a chase camera too.
  downward(trunk, [
    [1.079, .163, .168, -.500], [1.066, .169, .172, -.494],
    [1.04, .176, .178, -.484], [1.012, .179, .18, -.475], [1.001, .177, .177, -.473],
  ], (_x, y, _z, a) => mix(mix(deepTeal, teal, .73 + .18 * sin(2 * a)), jade,
    .65 * ease(1.056, 1.076, y) + .45 * ease(1.014, 1.003, y)), 44);
  // A shaped cloth shell draped down the chest; angular position determines
  // the depth of its off-centre front point.
  surface(trunk, 9, 64, (t, a) => {
    const f = max(0, -sin(a - .22)), point = f ** 7;
    const y = 1.029 - t * (.018 + .168 * point);
    const zc = -.48 + t * (.013 + .06 * point);
    const w = .18 + t * .015 * point;
    return [w * cos(a), y, zc + (.184 + .027 * t * point) * sin(a)];
  }, (_x, _y, _z, a, t) => mix(mix(teal, deepTeal, .18 + .19 * sin(3 * a + t)), jade,
    .64 * ease(.79, .89, t) * (1 - ease(.90, .98, t))));
  for (const s of [-1, 1]) {
    stroke(trunk, [[.061, 1.046, -.322], [.064 + s * .024, 1.034, -.281],
      [.067 + s * .045, 1.012, -.223 + .013 * s]],
    [.014, .027, .001], s > 0 ? teal : jade, .38);
  }
  ellipsoid(trunk, [.060, 1.046, -.319], [.026, .022, .021], brass, metal);
  ellipsoid(trunk, [.066, 1.051, -.301], [.012, .01, .005], brassLight, metal);

  // The tail is one uninterrupted curved plume, from sturdy root to a fine
  // hooked tip. Its section plane turns with the spine of the plume.
  const tail = group(trunk, 'Brush tail', 0, .816, .514);
  const trail = [
    [0, .004, .002, .056, .064], [.003, .03, .095, .072, .082],
    [.008, .089, .183, .092, .107], [.013, .175, .26, .094, .111],
    [.021, .264, .305, .082, .098], [.038, .351, .326, .061, .073],
    [.061, .411, .321, .041, .047], [.09, .458, .304, .018, .022], [.104, .475, .284, .002, .003],
  ];
  surface(tail, 40, 36, (t, a) => {
    const [x, y, z, w, d] = rowAt(trail, t), p = rowAt(trail, max(0, t - .001)), q = rowAt(trail, min(1, t + .001));
    const angle = atan2(q[1] - p[1], q[2] - p[2]);
    return [x + w * cos(a), y + d * cos(angle) * sin(a), z - d * sin(angle) * sin(a)];
  }, (_x, _y, _z, a, t) => {
    const coat = mix(caramel, ginger, .48 + .36 * sin(a));
    return mix(coat, mix(flax, ivory, .76), ease(.555, .596, t + .029 * cos(3 * a) + .02 * sin(a)));
  });

  type Leg = {
    thigh: THREE.Group; shin: THREE.Group; hock?: THREE.Group; paw: THREE.Group;
    fore: boolean; side: number; height: number; l1: number; l2: number;
  };
  const legs: Leg[] = [];
  for (const fore of [true, false]) for (const s of [-1, 1]) {
    const height = fore ? .76 : .745, l1 = fore ? .338 : .31, l2 = fore ? .36 : .315;
    const thigh = group(trunk, fore ? 'Shoulder' : 'Haunch', s * (fore ? .146 : .147), height, fore ? -.333 : .365);
    const shin = group(thigh, fore ? 'Forearm' : 'Gaskin', 0, -l1, 0);
    const coat: Paint = (_x, _y, _z, a, t) => mix(mix(caramel, ginger, .27 + .34 * cos(a) * s), copper, .11 * t);
    downward(thigh, fore ? [
      [.09, .059, .076, .004], [.014, .085, .098, .003], [-.098, .081, .097, -.001],
      [-.214, .061, .074, .004], [-.293, .050, .058, .009], [-l1, .05, .051, 0],
      [-l1 - .038, .029, .031, -.001],
    ] : [
      [.112, .053, .074, .006], [.048, .09, .113, .01], [-.045, .108, .14, .011],
      [-.13, .097, .126, .022], [-.221, .078, .094, .021], [-l1, .059, .063, 0],
      [-l1 - .036, .037, .04, 0],
    ], coat, 24);
    const sockAt = fore ? (s > 0 ? .51 : .44) : .93;
    const sock: Paint = (x, _y, _z, a, t) => mix(mix(ginger, caramel, .46 + .3 * cos(a)),
      mix(flax, ivory, .75), ease(sockAt - .025, sockAt + .015, t + .04 * sin(3 * a + s) + x * .2));
    downward(shin, [
      [.044, .039, .04, .002], [0, fore ? .053 : .061, fore ? .057 : .065, .002],
      [-.061, fore ? .055 : .066, fore ? .058 : .084, .009],
      [-l2 * .53, .044, fore ? .045 : .061, .009], [-l2 * .88, .036, .041, .006],
      [-l2, .039, .047, .004], [-l2 - .023, .031, .031, 0],
    ], sock);
    const hock = fore ? undefined : group(shin, 'Hock', 0, -l2, 0);
    if (hock) downward(hock, [
      [.038, .027, .032, .003], [.005, .04, .049, .005], [-.056, .034, .039, .003],
      [-.125, .034, .036, .002], [-.158, .036, .043, 0],
    ], (_x, _y, _z, a, t) => mix(caramel, ivory, ease(.12, .38, t + .07 * sin(a + s))));
    const paw = group(hock ?? shin, 'White paw', 0, hock ? -.153 : -l2, 0);
    lengthwise(paw, [
      [-.109, .018, -.063, -.039], [-.101, .049, -.072, -.024], [-.077, .06, -.075, -.006],
      [-.043, .063, -.075, .011], [-.005, .057, -.072, .03], [.029, .047, -.066, .025],
      [.045, .028, -.052, .003], [.049, .009, -.035, -.02],
    ], (_x, _y, _z, a) => mix(ivory, flax, .62 * ease(.1, -.88, sin(a))), 24);
    for (const side of [-1, 1]) stroke(paw, [
      [side * .020, -.039, -.105], [side * .022, -.023, -.097], [side * .023, -.012, -.078],
    ], [.001, .0024, .0005], flax);
    legs.push({ thigh, shin, hock, paw, height, fore, side: s, l1, l2 });
  }
  for (const [part, mats] of batches) for (const [mat, b] of mats) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.vertices, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
    g.setIndex(b.indices); g.computeVertexNormals(); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true;
    part.add(mesh);
  }

  let phase = .2, last = Number.NaN, jump = 0;
  function animate(elapsed: number, speed: number, airborne: boolean, bark: number) {
    const v = clamp(speed), voice = clamp(bark);
    const delta = Number.isFinite(last) && elapsed >= last ? min(elapsed - last, .1) : 0;
    phase += delta * tau * (1.2 + v * 1.52);
    if (!Number.isFinite(last) || elapsed < last) { phase = .2; jump = airborne ? 1 : 0; }
    last = elapsed;
    jump += ((airborne ? 1 : 0) - jump) * (1 - Math.exp(-delta * 21));
    const drive = sqrt(v) * (1 - jump), breath = sin(elapsed * 2.28);
    const bob = .004 * breath + drive * (.010 - .019 * cos(2 * phase));
    trunk.position.y = bob;
    trunk.rotation.z = drive * .017 * sin(phase);
    head.rotation.x = .024 * breath + drive * .046 * cos(2 * phase + .6) + .125 * jump + .16 * voice;
    head.rotation.y = (.059 * sin(elapsed * .74) + .014 * sin(elapsed * 1.83)) * (1 - .80 * v);
    head.rotation.z = .028 * sin(elapsed * .91 + .4) * (1 - v) - .045 * voice;
    jaw.rotation.x = -.025 - .086 * v - .49 * voice;
    tongue.position.z = -.028 * voice;
    const clock = ((elapsed % 5.7) + 5.7) % 5.7;
    const blink = (time: number) => max(0, 1 - abs(clock - time) / .102) ** 1.22;
    for (const eye of eyes) eye.scale.y = max(.08, 1 - .94 * max(blink(2.14), blink(5.36) * .87));
    for (let i = 0; i < ears.length; i++) {
      const s = i ? 1 : -1;
      ears[i].rotation.x = .03 * sin(elapsed * 2.2 + i) + drive * .18 * sin(2 * phase - .4) + jump * .27 + voice * .18;
      ears[i].rotation.z = s * (.03 * sin(elapsed * 2 + i) + .095 * drive * cos(phase + .3) + .15 * jump);
    }
    tail.rotation.y = (.39 + .16 * v + .12 * voice) * sin(elapsed * 5.15 + .7 * sin(elapsed * 1.1));
    tail.rotation.x = .08 * sin(elapsed * 3.2) + drive * .18 * sin(phase + .4) + jump * .33;
    tail.rotation.z = -.13 * sin(elapsed * 5.15 + .5);

    // Diagonal trot. Solve to planted feet so breathing doesn't lift the dog
    // off the ground. Hind legs add an articulated metatarsal behind the toes.
    for (const leg of legs) {
      const { fore, side, height, l1, l2 } = leg;
      const swing = phase + (side * (fore ? 1 : -1) < 0 ? PI : 0);
      const stride = .158 * drive * cos(swing);
      const lift = .115 * drive * max(0, sin(swing)) ** 1.6;
      const heel = fore ? 0 : .153;
      const heelAngle = fore ? 0 : .39 + drive * .24 * sin(swing - .4) + jump * .31;
      let z = (fore ? -.014 : -.038) + stride + (fore ? -.125 : .105) * jump;
      let down = height - .075 + bob + side * .146 * sin(trunk.rotation.z) - lift - jump * (fore ? .142 : .157);
      z += heel * sin(heelAngle);
      down -= heel * cos(heelAngle);
      const r = clamp(Math.hypot(z, down), abs(l1 - l2) + .0001, l1 + l2 - .0001);
      const bend = fore ? -1 : 1;
      const upper = atan2(-z, down) + bend * acos(clamp((r * r + l1 * l1 - l2 * l2) / (2 * r * l1), -1, 1));
      const lower = -bend * acos(clamp((r * r - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1));
      leg.thigh.rotation.x = upper;
      leg.shin.rotation.x = lower;
      if (leg.hock) leg.hock.rotation.x = heelAngle - upper - lower;
      leg.paw.rotation.x = -(fore ? upper + lower : heelAngle) - .16 * drive * max(0, sin(swing)) - .28 * jump;
    }
  }
  animate(0, 0, false, 0);
  return { root, animate };
}
