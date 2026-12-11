import * as T from 'three';
import { ground, hash } from './world-land';

export type V = [number, number, number];
export const color = (hex: number | string) => new T.Color(hex);
const WHITE = color(0xffffff);
export class Triangles {
  positions: number[] = [];
  colors: number[] = [];
  tri(a: V, b: V, c: V, ca = WHITE, cb = ca, cc = ca) {
    this.positions.push(...a, ...b, ...c);
    this.colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return g;
  }
  mesh(name: string, parent: T.Object3D, double = false) {
    const m = new T.Mesh(this.geometry(), new T.MeshLambertMaterial({
      vertexColors: true, side: double ? T.DoubleSide : T.FrontSide,
    }));
    m.name = name;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
}

// Each rock/crown is cut from asymmetric rings, not uniformly scaled spheres.
function lump(seed: number, leaf: boolean) {
  const n = leaf ? 8 : 7, rings: V[][] = [], t = new Triangles();
  const heights = leaf ? [-.94, -.51, .27, .73] : [-.87, -.57, .36, .72];
  const radii = leaf ? [.39, .87, 1, .61] : [.59, .93, .95, .63];
  for (let j = 0; j < heights.length; j++) {
    const ring: V[] = [];
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n + .29 * (hash(i + 11, seed) - .5) + j * .065;
      const r = radii[j] * (.82 + .28 * hash(i * 3 + j, seed));
      ring.push([r * Math.cos(a) + j * .035, heights[j] + .24 * (hash(i, seed + j) - .5), r * Math.sin(a)]);
    }
    rings.push(ring);
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a = rings[j][i], b = rings[j][k], c = rings[j + 1][k], d = rings[j + 1][i];
    const shade = .77 + j * .075 + .09 * hash(i, j + seed);
    t.tri(a, d, b, WHITE.clone().multiplyScalar(shade));
    t.tri(b, d, c, WHITE.clone().multiplyScalar(shade + .03));
  }
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    t.tri(rings[3][i], [.16, .91, -.07], rings[3][k]);
    t.tri(rings[0][i], rings[0][k], [0, -.99, 0], WHITE.clone().multiplyScalar(.7));
  }
  return t.geometry();
}

function grass(reed: boolean) {
  const g = new Triangles(), low = color(0x9ca681), tip = color(0xffefd0);
  for (let i = 0; i < (reed ? 7 : 9); i++) {
    const a = i * 2.4, r = .1 + .21 * hash(i, 9);
    const sx = Math.cos(a) * r, sz = Math.sin(a) * r;
    const w = reed ? .04 : .06 + .055 * hash(i, 2), h = .46 + .57 * hash(i, 3);
    const dx = Math.cos(a + .8) * (reed ? .18 : .41), dz = Math.sin(a + .8) * (reed ? .18 : .41);
    const px = Math.cos(a + 1.57) * w, pz = Math.sin(a + 1.57) * w;
    const l: V = [sx - px, 0, sz - pz], rgt: V = [sx + px, 0, sz + pz];
    const knee: V = [sx + dx * .37 - px * .32, h * .65, sz + dz * .37 - pz * .32];
    g.tri(l, rgt, knee, low, low, WHITE);
    g.tri(knee, rgt, [sx + dx, h, sz + dz], WHITE, low, tip);
  }
  return g.geometry();
}
function flower() {
  const g = new Triangles();
  const center: V = [0,.013,0];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.0472, cx = Math.cos(a), sz = Math.sin(a);
    const l: V = [.66*cx-.43*sz,.16,.66*sz+.43*cx], r: V = [.66*cx+.43*sz,.16,.66*sz-.43*cx];
    g.tri(center,l,r);
    g.tri(l,[cx,.24,sz],r);
  }
  return g.geometry();
}
function templates() {
  return {
    rock: lump(9, false), slab: lump(23, false),
    crown: lump(12, true), sprays: lump(31, true),
    sphere: new T.IcosahedronGeometry(1,0),
    stalk: new T.CylinderGeometry(.72,1,1,3,1,true),
    twig: new T.CylinderGeometry(.70,1,1,6,1,true),
    pole: new T.CylinderGeometry(.91,1,1,8),
    box: new T.BoxGeometry(1,1,1), blade: grass(false), reed: grass(true), bloom: flower(),
  };
}
type Shape = keyof ReturnType<typeof templates>;
interface Instance { transform: T.Matrix4; tint: T.Color }
const up = new T.Vector3(0,1,0);
export class Atelier {
  private batches = new Map<Shape, Instance[]>();
  private dummy = new T.Object3D();
  private blockers = new Map<string, {x: number; z: number; r2: number}[]>();
  private shadePos: number[] = [];
  private shadeCol: number[] = [];
  readonly root: T.Group;
  constructor(root: T.Group) { this.root = root; }
  private submit(key: Shape, hex: number | T.Color) {
    this.dummy.updateMatrix();
    let batch = this.batches.get(key);
    if (!batch) this.batches.set(key, batch = []);
    batch.push({transform: this.dummy.matrix.clone(), tint: typeof hex === 'number' ? color(hex) : hex});
  }
  put(key: Shape, p: V, s: V, hex: number | T.Color, ry = 0, rx = 0, rz = 0) {
    this.dummy.position.set(...p); this.dummy.scale.set(...s); this.dummy.rotation.set(rx,ry,rz,'YXZ');
    this.submit(key, hex);
  }
  stick(a: V, b: V, radius: number, hex: number, straight = false) {
    const v = new T.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), len = v.length();
    if (len < .001) return;
    this.dummy.position.set((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    this.dummy.quaternion.setFromUnitVectors(up, v.normalize());
    this.dummy.scale.set(radius,len,radius); this.submit(radius < .025 ? 'stalk' : straight ? 'pole' : 'twig', hex);
  }
  block(x: number, z: number, r: number) {
    for(let i = Math.floor((x-r)/5); i<=Math.floor((x+r)/5); i++)
      for(let j = Math.floor((z-r)/5); j<=Math.floor((z+r)/5); j++) {
        const k = `${i}:${j}`, list = this.blockers.get(k) ?? [];
        list.push({x,z,r2:r*r}); this.blockers.set(k,list);
      }
  }
  free(x: number, z: number) {
    return !(this.blockers.get(`${Math.floor(x/5)}:${Math.floor(z/5)}`) ?? [])
      .some(p => (x-p.x)**2+(z-p.z)**2 < p.r2);
  }
  shade(x: number, z: number, rx: number, rz: number, strength = .19) {
    const point = (angle: number, radius: number, alpha: number) => {
      const px=x+Math.cos(angle)*rx*radius, pz=z+Math.sin(angle)*rz*radius;
      this.shadePos.push(px,ground(px,pz)+.035,pz); this.shadeCol.push(.065,.098,.087,alpha);
    };
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
      point(a,0,strength); point(b,.59,strength*.76); point(a,.59,strength*.76);
      point(a,.59,strength*.76); point(b,.59,strength*.76); point(b,1,0);
      point(a,.59,strength*.76); point(b,1,0); point(a,1,0);
    }
  }
  finish() {
    const shapes = templates();
    for (const [k, rows] of this.batches) {
      const geom = shapes[k], thin = k === 'blade' || k === 'reed' || k === 'bloom';
      const material = new T.MeshLambertMaterial({vertexColors: !!geom.getAttribute('color'),
        side: thin ? T.DoubleSide : T.FrontSide});
      const mesh = new T.InstancedMesh(geom,material,rows.length);
      mesh.name = `Taller de la sierra · ${k}`;
      mesh.castShadow = !thin && k !== 'sphere' && k !== 'stalk'; mesh.receiveShadow = !thin;
      rows.forEach((v,i) => { mesh.setMatrixAt(i,v.transform); mesh.setColorAt(i,v.tint); });
      this.root.add(mesh);
    }
    if (this.shadePos.length) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.shadePos,3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.shadeCol,4));
      const m = new T.Mesh(g,new T.MeshBasicMaterial({transparent:true, vertexColors:true, depthWrite:false,
        polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2}));
      m.name = 'Sombras de contacto'; this.root.add(m);
    }
    this.batches.clear(); this.shadePos = []; this.shadeCol = [];
  }
}
