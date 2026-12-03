import {
  BufferAttribute,
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Quaternion,
  RingGeometry,
  Shape,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { JawEstimateParams, ToothEstimate } from '@/types/xray';
import { BONE_COLOR, FDI_LOWER, FDI_UPPER, TOOTH_COLOR, toothArch, toothId, toothKind, type ToothKind } from '@/data/demoAnatomy';

/**
 * Procedural synthetic jaw anatomy — NOT patient data.
 *
 * Coordinate system (units ≈ millimetres):
 *   +Y up, +Z towards the face (anterior), the viewer looking at the face sees
 *   the patient's right on screen-left, so quadrants 1 and 4 (patient's right)
 *   lie at X < 0, quadrants 2 and 3 at X > 0.
 *   The occlusal plane is y = 0; upper crowns point down, lower crowns up.
 */

export interface SyntheticJaw {
  group: Group;
  /** meshReference (= anatomy id) -> mesh */
  meshes: Map<string, Mesh>;
  /**
   * `gap-<fdi>` -> marker where an annotated missing tooth would stand (estimate only).
   * Hidden by default; shown by "Changes from the X-ray". Not anatomy: not selectable.
   */
  gaps: Map<string, Mesh>;
  dispose: () => void;
}

/** Colour of "missing" on the X-ray, the chart and these markers (--jv-missing). */
const GAP_COLOR = '#e07a72';

/** A ghost crown with a ring at the occlusal end: "a tooth was here". */
function gapMarker(dims: ToothDims): Mesh {
  const ghost = new BoxGeometry(dims.width * 0.78, dims.crown * 0.85, dims.depth * 0.78);
  ghost.translate(0, dims.crown * 0.45, 0);
  const ring = new RingGeometry(dims.width * 0.34, dims.width * 0.46, 32);
  ring.rotateX(-Math.PI / 2);
  ring.translate(0, dims.crown * 0.9, 0);
  const geo = mergeGeometries([ghost.toNonIndexed(), ring.toNonIndexed()], true) ?? ghost;
  const mats = [
    new MeshBasicMaterial({ color: GAP_COLOR, transparent: true, opacity: 0.22, depthWrite: false }),
    new MeshBasicMaterial({ color: GAP_COLOR, transparent: true, opacity: 0.95, side: DoubleSide, depthWrite: false }),
  ];
  const m = new Mesh(geo, mats);
  m.raycast = () => undefined;
  m.renderOrder = 2;
  m.visible = false;
  return m;
}

interface ToothDims {
  width: number; // mesiodistal
  depth: number; // buccolingual
  crown: number; // crown height
  root: number; // root length
}

const UPPER_DIMS: Record<ToothKind, ToothDims> = {
  'incisor-central': { width: 8.6, depth: 7.0, crown: 10.5, root: 13 },
  'incisor-lateral': { width: 6.6, depth: 6.0, crown: 9.0, root: 13 },
  canine: { width: 7.6, depth: 8.0, crown: 10.0, root: 17 },
  premolar: { width: 7.0, depth: 9.0, crown: 8.2, root: 14 },
  molar: { width: 10.0, depth: 11.0, crown: 7.2, root: 13 },
};
const LOWER_DIMS: Record<ToothKind, ToothDims> = {
  'incisor-central': { width: 5.2, depth: 5.8, crown: 9.0, root: 12.5 },
  'incisor-lateral': { width: 5.8, depth: 6.2, crown: 9.5, root: 14 },
  canine: { width: 7.0, depth: 7.6, crown: 11.0, root: 16 },
  premolar: { width: 7.1, depth: 8.0, crown: 8.0, root: 14 },
  molar: { width: 10.8, depth: 10.2, crown: 7.5, root: 14 },
};

/** Molars get slightly smaller towards the back (M1 > M2 > M3). */
function dimsFor(fdi: number): ToothDims {
  const kind = toothKind(fdi);
  const d = { ...(toothArch(fdi) === 'upper' ? UPPER_DIMS : LOWER_DIMS)[kind] };
  const pos = fdi % 10;
  if (pos === 5) d.width *= 0.96;
  if (pos === 7) {
    d.width *= 0.92;
    d.crown *= 0.96;
  }
  if (pos === 8) {
    d.width *= 0.85;
    d.crown *= 0.92;
    d.root *= 0.85;
  }
  return d;
}

const OCCLUSAL_GAP = 0.35;

// ---------------------------------------------------------------- arch curve

/** Half arch (patient's left, X > 0) from the midline backwards. */
/** Per-axis multipliers of the arch form (X = width, Z = depth). */
interface ArchScale {
  x: number;
  z: number;
}
const UNIT: ArchScale = { x: 1, z: 1 };

function halfArch(scale: number, as: ArchScale = UNIT): CatmullRomCurve3 {
  const pts = [
    [0, 27],
    [8, 25],
    [15, 20.5],
    [20, 13],
    [23, 4],
    [25.5, -6],
    [27.5, -17],
    [29, -28],
    [30, -36],
  ].map(([x, z]) => new Vector3(x * scale * as.x, 0, z * scale * as.z));
  return new CatmullRomCurve3(pts, false, 'centripetal');
}

/** Full arch from right back (X<0) through the midline to left back (X>0). */
function fullArch(scale: number, extendBack = 1, as: ArchScale = UNIT): CatmullRomCurve3 {
  const half = halfArch(scale, as).points.map((p) => p.clone());
  const last = half[half.length - 1];
  const prev = half[half.length - 2];
  const ext = last.clone().add(last.clone().sub(prev).multiplyScalar(extendBack * 0.4));
  half.push(ext);
  const left = half.slice(1);
  const right = left.map((p) => new Vector3(-p.x, p.y, p.z)).reverse();
  return new CatmullRomCurve3([...right, half[0], ...left], false, 'centripetal');
}

// ---------------------------------------------------------------- teeth

function toothGeometry(kind: ToothKind, d: ToothDims, lowerMolar: boolean): BufferGeometry {
  // Normalised lathe profile: radius r (0..0.5 of width) vs height y.
  const c = d.crown;
  const rt = d.root;
  const prof: Array<[number, number]> = [];
  const rootSteps = 10;
  for (let i = 0; i <= rootSteps; i++) {
    const t = i / rootSteps; // 0 apex -> 1 CEJ
    const r = 0.06 + 0.34 * Math.pow(Math.sin((t * Math.PI) / 2), 0.8);
    prof.push([r, -rt + t * rt]);
  }
  const pointed = kind === 'canine';
  const crownSteps = 14;
  for (let i = 1; i <= crownSteps; i++) {
    const t = i / crownSteps; // 0 CEJ -> 1 tip
    let r: number;
    if (kind === 'molar' || kind === 'premolar') {
      // bulge (height of contour) then a rounded occlusal table
      r = 0.4 + 0.1 * Math.sin(Math.min(1, t / 0.45) * (Math.PI / 2));
      if (t > 0.72) r = 0.5 - 0.5 * Math.pow((t - 0.72) / 0.28, 2.2) * 0.62;
    } else if (pointed) {
      r = 0.4 + 0.1 * Math.sin(Math.min(1, t / 0.4) * (Math.PI / 2));
      if (t > 0.45) r = 0.5 * Math.pow(1 - (t - 0.45) / 0.55, 0.9) + 0.02;
    } else {
      r = 0.36 + 0.14 * Math.sin(Math.min(1, t / 0.75) * (Math.PI / 2));
      if (t > 0.9) r = 0.5 - 0.5 * Math.pow((t - 0.9) / 0.1, 2) * 0.55;
    }
    prof.push([Math.max(r, 0.015), t * c]);
  }
  prof.push([0.0, c * (kind === 'molar' || kind === 'premolar' ? 0.97 : 1.0)]);

  const lathe = new LatheGeometry(
    prof.map(([r, y]) => new Vector2(r, y)),
    40,
  );
  lathe.deleteAttribute('uv');
  lathe.deleteAttribute('normal');
  const geo = mergeVertices(lathe, 1e-4);
  lathe.dispose();

  const pos = geo.getAttribute('position') as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const y = v.y;
    const th = Math.atan2(v.z, v.x); // 0 = mesiodistal (+x), ±π/2 = buccal/lingual
    const rr = Math.hypot(v.x, v.z); // normalised radius 0..0.5
    let sx = d.width;
    let sz = d.depth;
    let ny = y;
    if (y > 0) {
      const t = y / c;
      if (kind === 'incisor-central' || kind === 'incisor-lateral') {
        sz *= 1 - 0.72 * Math.pow(t, 1.3); // blade-like incisal edge
        sx *= 1 + 0.05 * t;
      } else if (kind === 'canine') {
        sz *= 1 - 0.35 * t;
      } else {
        // cusps on the occlusal table
        const top = Math.max(0, (t - 0.6) / 0.4);
        const radial = rr / 0.5;
        let cusp = 0;
        if (kind === 'molar') cusp = -Math.cos(4 * th) * 0.5 + 0.5;
        else cusp = Math.pow(Math.abs(Math.sin(th)), 2); // buccal + lingual cusps
        const fossa = (1 - radial) * 0.9;
        ny = y + top * (cusp * 0.9 * radial - fossa) * (c * 0.16);
        // buccal surface slightly wider than lingual
        if (Math.sin(th) > 0) sz *= 1 + 0.04 * t;
      }
    } else {
      // roots: flattened mesiodistally; molars hint at two/three roots
      const t = -y / rt; // 0 CEJ -> 1 apex
      sx *= 1 - 0.18 * t;
      sz *= 1 - 0.1 * t;
      if (kind === 'molar') {
        const split = Math.min(1, Math.max(0, (t - 0.25) / 0.4));
        const lobes = lowerMolar ? Math.abs(Math.cos(th)) : 0.5 + 0.5 * Math.abs(Math.cos(1.5 * th));
        const k = 1 - split * 0.45 * (1 - lobes);
        sx *= k;
        sz *= k;
      }
    }
    pos.setXYZ(i, v.x * sx, ny, v.z * sz);

    // enamel white on the crown, warmer dentin/cementum tone on the root
    const blend = Math.min(1, Math.max(0, (y + 0.8) / 1.6));
    const tipT = y > 0 ? y / c : 0;
    const r = 0.9 + 0.1 * blend - 0.03 * tipT * (kind.startsWith('incisor') ? 1 : 0);
    const g = 0.83 + 0.15 * blend - 0.02 * tipT;
    const b = 0.68 + 0.3 * blend;
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

interface PlacedTooth {
  fdi: number;
  dims: ToothDims;
  position: Vector3;
  outward: Vector3; // buccal direction in XZ
  tangent: Vector3;
}

function placeArch(fdis: number[], upper: boolean, as: ArchScale = UNIT): PlacedTooth[] {
  const scale = upper ? 1 : 0.93;
  const curve = halfArch(scale, as);
  const len = curve.getLength();
  const out: PlacedTooth[] = [];
  // fdis given on the chart order; split into patient's right (q1/q4) and left (q2/q3)
  for (const side of [1, -1] as const) {
    const teeth = fdis
      .filter((f) => {
        const q = Math.floor(f / 10);
        const left = q === 2 || q === 3;
        return side === 1 ? left : !left;
      })
      .sort((a, b) => (a % 10) - (b % 10));
    const dims = teeth.map(dimsFor);
    const total = dims.reduce((s, d) => s + d.width, 0);
    const fit = Math.min(1, (len * 0.92) / total);
    let s = 0;
    teeth.forEach((fdi, i) => {
      const w = dims[i].width * fit;
      const u = Math.min(0.999, (s + w / 2) / len);
      s += w;
      const p = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      p.x *= side;
      tan.x *= side;
      // outward (buccal) normal in XZ plane
      const n = new Vector3(tan.z, 0, -tan.x).multiplyScalar(side);
      if (n.dot(new Vector3(p.x, 0, p.z)) < 0) n.negate();
      out.push({ fdi, dims: dims[i], position: p, outward: n.normalize(), tangent: tan.normalize() });
    });
  }
  return out;
}

export interface ArchSlot {
  fdi: number;
  /** position on the template arch (top view), units ≈ mm, +z = anterior */
  x: number;
  z: number;
  width: number;
  depth: number;
  /** rotation of the tooth in the top view (radians, around +y) */
  angle: number;
}

/**
 * Where each tooth sits on the (personalised) template arch, seen from above.
 * Used by the "panoramic folds into an arch" diagram; same placement as the 3D model.
 */
export function archLayout(arch: 'upper' | 'lower', params?: Pick<JawEstimateParams, 'archWidth' | 'archDepth'>): ArchSlot[] {
  const as: ArchScale = params ? { x: params.archWidth || 1, z: params.archDepth || 1 } : UNIT;
  const upper = arch === 'upper';
  return placeArch([...(upper ? FDI_UPPER : FDI_LOWER)], upper, as).map((t) => ({
    fdi: t.fdi,
    x: t.position.x,
    z: t.position.z,
    width: t.dims.width,
    depth: t.dims.depth,
    angle: Math.atan2(t.outward.x, t.outward.z),
  }));
}

function toothMatrix(t: PlacedTooth, upper: boolean, tiltDeg = 0): Matrix4 {
  const kind = toothKind(t.fdi);
  const yaw = Math.atan2(t.outward.x, t.outward.z);
  const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
  // labial flare of anterior teeth, slight lingual tilt of lower molars
  const flare = kind.startsWith('incisor') ? (upper ? 0.32 : 0.2) : kind === 'canine' ? 0.14 : kind === 'molar' ? -0.06 : 0;
  const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), upper ? -flare : flare);
  q.multiply(tilt);
  if (upper) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI));
  if (tiltDeg) {
    // mesiodistal tilt about the CEJ (tooth origin): + moves the crown towards distal.
    // Axis = crownDir x distal, so rotating crownDir by +angle swings it towards distal.
    const crownDir = new Vector3(0, upper ? -1 : 1, 0);
    const axis = new Vector3().crossVectors(crownDir, t.tangent).normalize();
    q.premultiply(new Quaternion().setFromAxisAngle(axis, (tiltDeg * Math.PI) / 180));
  }
  const pos = t.position.clone();
  // curve of Spee / compensating curve: back teeth rise slightly towards the occlusal plane
  const back = Math.max(0, -pos.z - 5) * 0.03;
  // CEJ (y=0 of the tooth geometry) sits one crown height away from the occlusal plane,
  // so crown tips meet at the occlusal plane instead of interpenetrating.
  const crown = t.dims.crown;
  pos.y = upper ? OCCLUSAL_GAP + crown + back : -OCCLUSAL_GAP - crown + back;
  return new Matrix4().compose(pos, q, new Vector3(1, 1, 1));
}

// ---------------------------------------------------------------- bone

/**
 * Sweeps a rounded (super-ellipse) cross-section along a curve. The section is
 * given per sample in (outward, y) coordinates; ends taper shut.
 */
function sweep(
  curve: CatmullRomCurve3,
  samples: number,
  ring: number,
  section: (u: number) => { inner: number; outer: number; bottom: number; top: number; crest?: 'top' | 'bottom' },
  taper = 0.05,
  /** cross-section roundness: 1 = ellipse, < 1 = boxier super-ellipse */
  pw = 0.7,
): BufferGeometry {
  const positions: number[] = [];
  const index: number[] = [];
  const up = new Vector3(0, 1, 0);
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    const n = new Vector3().crossVectors(tan, up).normalize(); // points outward for this curve direction
    if (n.dot(new Vector3(p.x, 0, p.z - 0)) < 0 && Math.abs(p.x) > 1) n.negate();
    const sec = section(u);
    const e = Math.min(u, 1 - u);
    const k = e < taper ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - e / taper, 2))) : 1;
    const cy = (sec.top + sec.bottom) / 2;
    const hy = ((sec.top - sec.bottom) / 2) * (0.25 + 0.75 * k);
    const co = (sec.outer - sec.inner) / 2;
    const hw = ((sec.outer + sec.inner) / 2) * k;
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      let ox = co + Math.sign(ca) * Math.pow(Math.abs(ca), pw) * hw;
      const oy = cy + Math.sign(sa) * Math.pow(Math.abs(sa), pw) * hy;
      if (sec.crest) {
        // alveolar crest is thinner than the base of the bone
        const f = (oy - (cy - hy)) / Math.max(1e-6, 2 * hy);
        const toCrest = sec.crest === 'top' ? f : 1 - f;
        ox = co + (ox - co) * (1 - 0.38 * toCrest * toCrest);
      }
      positions.push(p.x + n.x * ox, oy, p.z + n.z * ox);
    }
  }
  for (let i = 0; i < samples; i++) {
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j;
      const b = i * ring + ((j + 1) % ring);
      const c = (i + 1) * ring + j;
      const dd = (i + 1) * ring + ((j + 1) % ring);
      index.push(a, c, b, b, c, dd);
    }
  }
  // end caps (fan to centre)
  for (const i of [0, samples]) {
    const base = positions.length / 3;
    let cx = 0,
      cyy = 0,
      cz = 0;
    for (let j = 0; j < ring; j++) {
      cx += positions[(i * ring + j) * 3];
      cyy += positions[(i * ring + j) * 3 + 1];
      cz += positions[(i * ring + j) * 3 + 2];
    }
    positions.push(cx / ring, cyy / ring, cz / ring);
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j;
      const b = i * ring + ((j + 1) % ring);
      if (i === 0) index.push(base, a, b);
      else index.push(base, b, a);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Light surface noise so bone does not look like plastic. */
function roughen(g: BufferGeometry, amp: number, seed: number) {
  const pos = g.getAttribute('position') as BufferAttribute;
  const nor = g.getAttribute('normal') as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const n =
      Math.sin(x * 0.9 + seed) * Math.cos(z * 0.8 - seed) * 0.5 +
      Math.sin(y * 1.3 + x * 0.4) * 0.3 +
      Math.sin(z * 2.1 + y * 1.7 + seed) * 0.2;
    pos.setXYZ(i, x + nor.getX(i) * n * amp, y + nor.getY(i) * n * amp, z + nor.getZ(i) * n * amp);
  }
  g.computeVertexNormals();
}

function upperJawGeometry(as: ArchScale = UNIT): BufferGeometry {
  const curve = fullArch(1.0, 1.2, as);
  const alveolar = sweep(curve, 140, 28, (u) => {
    const front = 1 - Math.min(1, Math.abs(u - 0.5) / 0.5); // 1 at midline
    return {
      inner: 5.2 + 1.6 * (1 - front),
      outer: 5.6 + 1.6 * (1 - front),
      bottom: OCCLUSAL_GAP + 9.2 + 2.6 * front,
      top: OCCLUSAL_GAP + 25 + 3 * front,
      crest: 'bottom',
    };
  }, 0.05, 0.88);
  roughen(alveolar, 0.25, 1.7);

  // palate: a vaulted plate closing the arch
  const half = halfArch(1.0, as);
  const rows = 26;
  const cols = 18;
  const pp: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const u = 0.04 + (i / rows) * 0.86;
    const p = half.getPointAt(u);
    const inner = Math.max(0.5, p.x - 4.2);
    for (let j = 0; j <= cols; j++) {
      const s = -1 + (2 * j) / cols;
      const x = s * inner;
      const vault = 1 - s * s;
      const y = OCCLUSAL_GAP + 15 + 7 * vault * Math.min(1, 0.4 + u * 1.4);
      pp.push(x, y, p.z - 0.5);
    }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const palate = new BufferGeometry();
  palate.setAttribute('position', new Float32BufferAttribute(pp, 3));
  palate.setIndex(idx);
  palate.computeVertexNormals();

  const merged = mergeGeometries([alveolar.toNonIndexed(), palate.toNonIndexed()]);
  alveolar.dispose();
  palate.dispose();
  // weld before computing normals: non-indexed geometry would shade flat (visible facets)
  merged.deleteAttribute('normal');
  const welded = mergeVertices(merged, 1e-3);
  merged.dispose();
  welded.computeVertexNormals();
  gumColors(welded, true, () => true);
  return welded;
}

function ramusShape(): Shape {
  // 2D outline in (back, up); origin near the back of the mandibular body
  const s = new Shape();
  s.moveTo(-10, -30);
  s.bezierCurveTo(-2, -33, 6, -33, 9, -27); // lower border to gonial angle
  s.bezierCurveTo(12, -22, 12, -14, 11.5, -4); // posterior border
  s.bezierCurveTo(11, 6, 12, 16, 13, 22); // condylar neck
  s.bezierCurveTo(14, 26, 9, 27.5, 7.5, 24); // condyle head
  s.bezierCurveTo(6, 19, 4, 15, 1.5, 15); // sigmoid notch
  s.bezierCurveTo(-1, 15, -2, 21, -4, 25); // coronoid process
  s.bezierCurveTo(-6, 26, -7, 22, -7, 18);
  s.bezierCurveTo(-7, 8, -10, 0, -14, -8); // anterior border down to body
  s.bezierCurveTo(-16, -14, -15, -24, -10, -30);
  return s;
}

function lowerJawGeometry(as: ArchScale = UNIT): BufferGeometry {
  const curve = fullArch(0.93, 1.0, as);
  const body = sweep(curve, 160, 28, (u) => {
    const front = 1 - Math.min(1, Math.abs(u - 0.5) / 0.5);
    const chin = Math.pow(front, 6);
    return {
      inner: 4.8 + 2.0 * (1 - front),
      outer: 4.8 + 2.0 * (1 - front) + 2.5 * chin,
      bottom: -OCCLUSAL_GAP - 37 - 3 * chin + 4 * (1 - front),
      top: -OCCLUSAL_GAP - 9.4 - 2.4 * front,
      crest: 'top',
    };
  }, 0.05, 0.85);
  roughen(body, 0.3, 4.2);
  gumColors(body, false, () => true);

  const parts: BufferGeometry[] = [body.toNonIndexed()];
  body.dispose();
  const end = curve.getPointAt(1);
  for (const side of [1, -1]) {
    const ext = new ExtrudeGeometry(ramusShape(), {
      depth: 3.2,
      bevelEnabled: true,
      bevelThickness: 1.4,
      bevelSize: 1.2,
      bevelSegments: 4,
      curveSegments: 18,
    });
    ext.deleteAttribute('uv');
    // shape x -> world -z (backwards), shape y -> world y, extrude z -> world x
    const m = new Matrix4().makeRotationY(Math.PI / 2);
    const flare = new Matrix4().makeRotationZ(side * 0.08);
    ext.applyMatrix4(m);
    ext.translate(-1.6, 0, 0);
    ext.applyMatrix4(flare);
    ext.translate(side * (Math.abs(end.x) + 1.5), -OCCLUSAL_GAP - 6, end.z + 6);
    const geo = ext.index ? ext.toNonIndexed() : ext;
    geo.deleteAttribute('normal');
    const merged = mergeVertices(geo, 1e-3);
    merged.computeVertexNormals();
    fillColor(merged, 1, 1, 1);
    parts.push(merged.toNonIndexed());
    ext.dispose();
  }
  for (const p of parts) if (p.getAttribute('normal')) p.deleteAttribute('normal');
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  const welded = mergeVertices(merged, 1e-3);
  merged.dispose();
  welded.computeVertexNormals();
  return welded;
}

// ---------------------------------------------------------------- estimate helpers

/** Alveolar crest levels: bone height scaling keeps the crest and moves the base. */
const UPPER_CREST_Y = OCCLUSAL_GAP + 10;
const LOWER_CREST_Y = -OCCLUSAL_GAP - 10;

/** Stretches bone away from the crest (upper: above it, lower: below it). */
function scaleBoneHeight(g: BufferGeometry, upper: boolean, k: number) {
  if (Math.abs(k - 1) < 1e-4) return;
  const pos = g.getAttribute('position') as BufferAttribute;
  const c = upper ? UPPER_CREST_Y : LOWER_CREST_Y;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (upper ? y > c : y < c) pos.setY(i, c + (y - c) * k);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
}

function fillColor(g: BufferGeometry, r: number, gg: number, b: number) {
  const n = g.getAttribute('position').count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    c[i * 3] = r;
    c[i * 3 + 1] = gg;
    c[i * 3 + 2] = b;
  }
  g.setAttribute('color', new Float32BufferAttribute(c, 3));
}

/**
 * Vertex colours of the bone: gum-pink near the alveolar crest fading into bone.
 * Colours are relative (white = the object's colour), so the user colour picker still works.
 */
const GUM: [number, number, number] = [0.98, 0.5, 0.52];
function gumColors(g: BufferGeometry, upper: boolean, include: (y: number) => boolean) {
  const pos = g.getAttribute('position') as BufferAttribute;
  const c = new Float32Array(pos.count * 3);
  const crest = upper ? UPPER_CREST_Y - 0.8 : LOWER_CREST_Y + 0.8;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const d = upper ? y - crest : crest - y; // distance away from the crest into the bone
    let t = 1;
    if (include(y) && d > -1.5) {
      const k = Math.min(1, Math.max(0, (d - 6.5) / 6));
      t = k * k * (3 - 2 * k);
    }
    c[i * 3] = GUM[0] + (1 - GUM[0]) * t;
    c[i * 3 + 1] = GUM[1] + (1 - GUM[1]) * t;
    c[i * 3 + 2] = GUM[2] + (1 - GUM[2]) * t;
  }
  g.setAttribute('color', new Float32BufferAttribute(c, 3));
}

/** Prosthetic crown shell: crown shape with a stub root, slightly oversized, uniform colour. */
function prostheticCrownGeometry(kind: ToothKind, d: ToothDims, lowerMolar: boolean): BufferGeometry {
  const g = toothGeometry(kind, { ...d, root: 0.8 }, lowerMolar);
  g.scale(1.04, 1.02, 1.04);
  fillColor(g, 1, 1, 1);
  return g;
}

/** Threaded implant fixture (CEJ at y=0, apex at y=-length) with a short abutment. */
function implantFixtureGeometry(d: ToothDims, length: number): BufferGeometry {
  const radius = Math.min(2.4, Math.max(1.6, Math.min(d.width, d.depth) * 0.22));
  const pitch = 0.8;
  const top = -0.2;
  const prof: Vector2[] = [new Vector2(0, -length)];
  // rounded apex
  prof.push(new Vector2(radius * 0.55, -length + 0.15));
  prof.push(new Vector2(radius * 0.8, -length + 0.6));
  let y = -length + 1.0;
  let crest = false;
  while (y < top - 0.9) {
    const taper = Math.min(1, 0.82 + 0.18 * ((y + length) / Math.max(1, length * 0.4)));
    prof.push(new Vector2(radius * (crest ? 1 : 0.8) * taper, y));
    crest = !crest;
    y += pitch / 2;
  }
  // smooth collar + platform
  prof.push(new Vector2(radius * 0.98, top - 0.6));
  prof.push(new Vector2(radius * 1.02, top));
  // abutment going up into the crown
  prof.push(new Vector2(radius * 0.7, top + 0.1));
  prof.push(new Vector2(radius * 0.62, 2.2));
  prof.push(new Vector2(0, 2.4));
  const lathe = new LatheGeometry(prof, 28);
  lathe.deleteAttribute('uv');
  lathe.deleteAttribute('normal');
  const g = mergeVertices(lathe, 1e-4);
  lathe.dispose();
  g.computeVertexNormals();
  fillColor(g, 1, 1, 1);
  return g;
}

/** One mesh, two material groups (part A -> material 0, part B -> material 1). */
function mergeTwo(a: BufferGeometry, b: BufferGeometry): BufferGeometry {
  const m = mergeGeometries([a, b], true);
  a.dispose();
  b.dispose();
  if (!m) throw new Error('mergeGeometries failed');
  return m;
}

// ---------------------------------------------------------------- assembly

function boneMaterial(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: BONE_COLOR,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0,
    sheen: 0.35,
    sheenRoughness: 0.7,
    sheenColor: '#ffe9de',
    side: DoubleSide,
  });
}

function toothMaterial(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: TOOTH_COLOR,
    vertexColors: true,
    roughness: 0.3,
    metalness: 0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    sheen: 0.15,
    sheenColor: '#ffffff',
  });
}

/** Titanium implant fixture. `keepColor`: anatomySync must not paint it with the tooth colour. */
function implantMetalMaterial(): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({
    color: '#a7afb6',
    vertexColors: true,
    roughness: 0.28,
    metalness: 1,
  });
  m.name = 'implant-titanium';
  m.userData.keepColor = true;
  m.userData.prosthetic = 'implant';
  return m;
}

/** Ceramic / metal-ceramic prosthetic crown: more opaque and glossy than enamel. */
function prostheticCrownMaterial(onImplant: boolean): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({
    color: onImplant ? '#eef0ee' : '#f6eedd',
    vertexColors: true,
    roughness: 0.14,
    metalness: onImplant ? 0 : 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  m.name = onImplant ? 'implant-crown-ceramic' : 'crown-metal-ceramic';
  m.userData.keepColor = true;
  m.userData.prosthetic = 'crown';
  return m;
}

/**
 * Builds the procedural jaw.
 * - No params: the synthetic demonstration anatomy (all 32 teeth, population average).
 * - With params: a PERSONALISED PARAMETRIC estimate (from a 2D X-ray annotation):
 *   arch form, bone height and per-tooth status / root length / tilt.
 *   Not a measured reconstruction.
 * Every tooth is ONE mesh registered as `tooth-<fdi>`; implant and crown teeth are
 * one mesh with two material groups, so picking / highlight / opacity work unchanged.
 */
export function buildSyntheticJaw(params?: JawEstimateParams): SyntheticJaw {
  const group = new Group();
  group.name = params ? 'xray-estimated-jaw' : 'synthetic-demo-jaw';
  const meshes = new Map<string, Mesh>();
  const gaps = new Map<string, Mesh>();
  const as: ArchScale = params ? { x: params.archWidth || 1, z: params.archDepth || 1 } : UNIT;
  const boneK = params?.boneHeight || 1;

  const add = (id: string, geo: BufferGeometry, mat: Material | Material[], matrix?: Matrix4) => {
    const mesh = new Mesh(geo, mat);
    mesh.name = id;
    mesh.userData.anatomyId = id;
    mesh.userData.meshReference = id;
    mesh.userData.synthetic = !params;
    mesh.userData.generated = true;
    if (params) mesh.userData.estimated = true;
    if (matrix) mesh.applyMatrix4(matrix);
    group.add(mesh);
    meshes.set(id, mesh);
  };

  const upperBone = upperJawGeometry(as);
  const lowerBone = lowerJawGeometry(as);
  scaleBoneHeight(upperBone, true, boneK);
  scaleBoneHeight(lowerBone, false, boneK);
  add('upper-jaw', upperBone, boneMaterial());
  add('lower-jaw', lowerBone, boneMaterial());

  for (const [fdis, upper] of [
    [FDI_UPPER, true],
    [FDI_LOWER, false],
  ] as const) {
    // place all 16 positions so a missing tooth leaves a gap instead of shifting neighbours
    for (const t of placeArch([...fdis], upper, as)) {
      const est: ToothEstimate | undefined = params?.teeth[t.fdi];
      const status = est?.status ?? 'present';
      if (status === 'missing') {
        const marker = gapMarker(t.dims);
        marker.name = `gap-${t.fdi}`;
        marker.userData.gapFdi = t.fdi;
        marker.applyMatrix4(toothMatrix(t, upper, 0));
        group.add(marker);
        gaps.set(marker.name, marker);
        continue;
      }
      const kind = toothKind(t.fdi);
      const lowerMolar = !upper && kind === 'molar';
      const rootScale = Math.min(1.6, Math.max(0.4, est?.rootScale ?? 1));
      const dims: ToothDims = { ...t.dims, root: t.dims.root * rootScale };
      const matrix = toothMatrix(t, upper, est?.tiltDeg ?? 0);
      const id = toothId(t.fdi);
      if (status === 'implant') {
        const fixtureLen = Math.min(14, Math.max(7, dims.root * 0.8));
        const geo = mergeTwo(implantFixtureGeometry(dims, fixtureLen), prostheticCrownGeometry(kind, t.dims, lowerMolar));
        add(id, geo, [implantMetalMaterial(), prostheticCrownMaterial(true)], matrix);
      } else if (status === 'crown') {
        const geo = mergeTwo(toothGeometry(kind, dims, lowerMolar), prostheticCrownGeometry(kind, t.dims, lowerMolar));
        add(id, geo, [toothMaterial(), prostheticCrownMaterial(false)], matrix);
      } else {
        add(id, toothGeometry(kind, dims, lowerMolar), toothMaterial(), matrix);
      }
    }
  }

  // centre at origin
  group.updateMatrixWorld(true);
  const box = new Vector3();
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const m of meshes.values()) {
    m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
    min.min(bb.min);
    max.max(bb.max);
  }
  box.addVectors(min, max).multiplyScalar(0.5);
  for (const m of meshes.values()) m.position.sub(box);
  for (const m of gaps.values()) m.position.sub(box);

  return {
    group,
    meshes,
    gaps,
    dispose: () => {
      for (const m of [...meshes.values(), ...gaps.values()]) {
        m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((x) => x.dispose());
      }
      meshes.clear();
      gaps.clear();
      group.clear();
    },
  };
}
