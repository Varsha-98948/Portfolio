import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group,
  LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector2, Vector3, type Material, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cells, cloth, crumple, glint, mesh, plate, sheets, spine, wood, worn } from "./textures";

/** One unit is a tenth of the shelf's own width on a laptop, about 100 pixels. y is 0 on the shelf and z is 0 on the wall. */
type At = [number, number, number];
type Placed = [Material, BufferGeometry, At?, At?];

const box = (w: number, h: number, d: number, r = 0.02, steps = 3) => new RoundedBoxGeometry(w, h, d, steps, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** A turned shape. Each point is a radius and a height, and may round its corner off. Its outside faces out, whichever way it is listed. */
const turned = (points: [number, number, number?][], around = 56, hollow = false) => {
  const line: Vector2[] = [];
  points.forEach(([x, y, round = 0], i) => {
    const here = new Vector2(x, y);
    const before = points[i - 1], after = points[i + 1];
    if (!round || !before || !after) return void line.push(here);
    const a = new Vector2(before[0] - x, before[1] - y), b = new Vector2(after[0] - x, after[1] - y);
    const cut = Math.min(round, a.length() / 2, b.length() / 2);
    a.setLength(cut).add(here);
    b.setLength(cut).add(here);
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      line.push(new Vector2((1 - t) ** 2 * a.x + 2 * t * (1 - t) * x + t * t * b.x, (1 - t) ** 2 * a.y + 2 * t * (1 - t) * y + t * t * b.y));
    }
  });
  const area = line.reduce((sum, p, i) => sum + p.x * line[(i + 1) % line.length].y - line[(i + 1) % line.length].x * p.y, 0);
  if (area < 0 !== hollow) line.reverse();
  return new LatheGeometry(line, around);
};
const rod = (from: At, to: At, r: number, around = 14) => {
  const a = new Vector3(...from), b = new Vector3(...to);
  const g = new CylinderGeometry(r, r, a.distanceTo(b), around);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};
const pipe = (points: At[], r: number, steps = 40, around = 10) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, r, around);

/** A moulding around an opening, with its corners cut at an angle. The outline runs outwards from the opening. */
const moulding = (w: number, h: number, outline: [number, number][]) => {
  const place: number[] = [], uv: number[] = [], index: number[] = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let run = 0;
  const along = outline.map(([o, z], i) => (run += i ? Math.hypot(o - outline[i - 1][0], z - outline[i - 1][1]) : 0));
  for (let s = 0; s < 4; s++) {
    const ends = [corners[s], corners[(s + 1) % 4]];
    const first = place.length / 3;
    outline.forEach(([o, z], i) =>
      ends.forEach(([sx, sy], e) => {
        place.push(sx * (w / 2 + o), sy * (h / 2 + o), z);
        uv.push((e ? 1 : -1) * ((s % 2 ? h : w) / 2 + o) + s * 0.37, along[i]);
      })
    );
    for (let i = 0; i < outline.length - 1; i++) {
      const a = first + i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(place), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};
const smooth = (points: [number, number][], steps: number): [number, number][] =>
  new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), false, "centripetal").getPoints(steps).map((p) => [p.x, p.y]);

/** Puts all parts of one material into one mesh. */
const build = (parts: Placed[], shadow = true) => {
  const group = new Group();
  const sorted = new Map<Material, BufferGeometry[]>();
  for (const [material, geometry, at, turn] of parts) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    g.clearGroups();
    if (at || turn) g = g.applyMatrix4(new Matrix4().compose(new Vector3(...(at ?? [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(turn ?? [0, 0, 0]))), new Vector3(1, 1, 1)));
    sorted.set(material, [...(sorted.get(material) ?? []), g]);
  }
  for (const [material, geometries] of sorted) {
    const m = new Mesh(mergeGeometries(geometries), material);
    m.castShadow = shadow;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
};

export interface Thing {
  id: string;
  /** Turns about the middle of its foot. */
  group: Group;
  x: number;
  z: number;
  yaw: number;
  /** Half of its foot, across and deep, for rocking on its edges. */
  foot: [number, number];
  /** The box a finger can hit: left, right, and top. */
  reach: [number, number, number];
  /** How far it can fall over, in radians. */
  fall: number;
}

const metal = (colour: string, rough: Texture | null, more: object = {}) => new MeshStandardMaterial({ color: colour, metalness: 1, roughness: 0.46, roughnessMap: rough, ...more });
const paint = (colour: string, roughness = 0.6, more: object = {}) => new MeshStandardMaterial({ color: colour, roughness, ...more });
const enamel = (colour: string, more: object = {}) => new MeshPhysicalMaterial({ color: colour, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.1, ...more });

/** `rest` lets the page breathe between two things, so scrolling and typing stay smooth while they are made. */
export async function makeThings(photo: Texture, rest: () => Promise<unknown>) {
  const scratches = worn([1, 1]);
  const gold = metal("#ffd48a", scratches);
  const leaf = metal("#ffd084", worn([1.4, 3]), { roughness: 0.52, bumpMap: scratches, bumpScale: 0.8 });
  const steel = metal("#c9c3bb", scratches, { roughness: 0.5 });
  const claret = enamel("#8a1a37");
  const cream = paint("#fbf3e4", 0.8);
  const black = paint("#1a181c", 0.42);
  const weave = cloth([5, 1]);

  await rest();

  /* ---------- the photo ---------- */
  const pw = 1.72, ph = pw / 0.865;
  const mat = 0.2;
  const iw = pw + mat * 2, ih = ph + mat * 2;
  const rim = 0.25;
  const outline = smooth([[0, 0.02], [0.004, 0.085], [0.03, 0.105], [0.06, 0.08], [0.075, 0.075], [0.105, 0.125], [0.16, 0.185], [0.21, 0.19], [0.243, 0.15], [0.25, 0.08], [0.25, -0.07]], 40);
  const back = plate(["Hi,", "I'm Varsha."], "#6d1530", "#f2c46c", 512, Math.round((512 * (ih + 0.3)) / (iw + 0.3)), 98, 5);
  const window = new Mesh(new PlaneGeometry(pw + 0.012, ph + 0.012), new MeshBasicMaterial({ map: photo, toneMapped: false }));
  window.position.set(0, ih / 2 + rim, 0.004);
  const glass = new Mesh(new PlaneGeometry(iw, ih), new MeshBasicMaterial({ map: glint(), transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false }));
  glass.position.set(0, ih / 2 + rim, 0.05);
  const frame = build([
    [leaf, moulding(iw, ih, outline), [0, ih / 2 + rim, 0]],
    [cream, moulding(pw, ph, [[0, 0.008], [0.022, 0.03], [0.023, 0.03], [mat + 0.02, 0.03]]), [0, ih / 2 + rim, 0]],
    [paint("#4d1023", 0.9), box(iw + 0.49, ih + 0.49, 0.05, 0.01), [0, ih / 2 + rim, -0.05]],
    [new MeshStandardMaterial({ map: back, roughness: 0.92, bumpMap: weave, bumpScale: 0.5 }), new PlaneGeometry(iw + 0.3, ih + 0.3), [0, ih / 2 + rim, -0.0765], [0, Math.PI, 0]],
  ]);
  frame.add(window, glass);

  await rest();

  /* ---------- the books ---------- */
  const paper = new MeshStandardMaterial({ map: sheets(), roughness: 0.95 });
  let pile = 0;
  const books = new Group();
  const volumes = (
    [
      ["DBMS", "#22304d", "#e9c987", 1.72, 0.36, 1.12, 0.03, 0.02],
      ["SQL", "#cf942f", "#4a1122", 1.56, 0.27, 1.02, -0.05, -0.05],
      ["C", "#8fb9d2", "#2a1420", 1.62, 0.31, 1.04, 0.04, 0.06],
      ["Java", "#8a1c39", "#f1cf8f", 1.36, 0.28, 0.94, -0.08, -0.13],
    ] as [string, string, string, number, number, number, number, number][]
  ).map(([title, cover, ink, w, t, d, x, turn]) => {
    const board = paint(cover, 0.86, { bumpMap: weave, bumpScale: 0.9 });
    // The spine is rounder in the middle and tucks in behind the boards.
    const round = new PlaneGeometry(w, t, 1, 18);
    const p = round.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.085 * Math.sqrt(Math.max(0, 1 - Math.abs((p.getY(i) * 2) / t) ** 2.6)));
    round.computeVertexNormals();
    const book = build([
      [new MeshStandardMaterial({ map: spine(title, cover, ink, w, t), roughness: 0.8, bumpMap: weave, bumpScale: 0.7 }), round, [0, t / 2, d / 2 - 0.02]],
      [board, box(w, 0.036, d, 0.012), [0, 0.018, 0]],
      [board, box(w, 0.036, d, 0.012), [0, t - 0.018, 0]],
      [paper, box(w - 0.09, t - 0.07, d - 0.05, 0.01), [0, t / 2, 0]],
    ]);
    book.position.set(x, pile, 0);
    book.rotation.y = turn;
    pile += t + 0.002;
    books.add(book);
    return book;
  });

  await rest();

  /* ---------- the trophy ---------- */
  const stone = enamel("#571026", { roughness: 0.3 });
  const first = new MeshStandardMaterial({ map: plate(["1st"], "#d9a650", "#4a1022", 256, 128, 104), metalness: 0.75, roughness: 0.42 });
  const handle = (side: number) => pipe(([[0.33, 1.17], [0.46, 1.25], [0.575, 1.18], [0.56, 0.98], [0.42, 0.86], [0.27, 0.83], [0.21, 0.8]] as [number, number][]).map(([x, y]) => [x * side, y, 0]), 0.034, 44, 12);
  const trophy = build([
    [stone, box(0.78, 0.1, 0.62, 0.025), [0, 0.05, 0]],
    [stone, box(0.66, 0.27, 0.5, 0.03), [0, 0.225, 0]],
    [first, new PlaneGeometry(0.36, 0.18), [0, 0.228, 0.2515]],
    [gold, turned([[0, 0.36], [0.2, 0.36], [0.2, 0.39, 0.02], [0.13, 0.42, 0.04], [0.05, 0.5, 0.05], [0.045, 0.56, 0.02], [0.085, 0.6, 0.03], [0.045, 0.64, 0.02], [0.06, 0.7, 0.04], [0.2, 0.78, 0.09], [0.3, 0.98, 0.12], [0.355, 1.26, 0.1], [0.385, 1.31, 0.02], [0.375, 1.335, 0.014], [0.35, 1.31, 0.02], [0.32, 1.24, 0.1], [0.26, 1, 0.1], [0.14, 0.84, 0.1], [0, 0.82]], 72)],
    [gold, handle(1)],
    [gold, handle(-1)],
  ]);

  /* ---------- the microphone ---------- */
  const ball = new BoxGeometry(1, 1, 1, 14, 14, 14);
  {
    const p = ball.getAttribute("position");
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // Evens out the squares before they are pushed onto the ball.
      v.set(Math.tan(v.x * 1.5708), Math.tan(v.y * 1.5708), Math.tan(v.z * 1.5708)).setLength(0.235);
      p.setXYZ(i, v.x, v.y * 1.06, v.z);
    }
    ball.computeVertexNormals();
  }
  const net = mesh();
  const grille = new MeshStandardMaterial({ map: net, bumpMap: net, bumpScale: 3, metalness: 0.85, roughness: 0.34 });
  const mic = new Group();
  mic.add(
    build([
      [claret, turned([[0, 0.12], [0.1, 0.12, 0.02], [0.2, 0.1, 0.06], [0.36, 0.06, 0.04], [0.375, 0.03, 0.02], [0.375, 0], [0, 0]], 64)],
      [gold, turned([[0.085, 0.11], [0.085, 0.16, 0.02], [0.03, 0.17, 0.01], [0.03, 0.9], [0.05, 0.9], [0.05, 0.98, 0.012], [0, 0.98]], 28)],
    ])
  );
  const head = build([
    [grille, ball, [0, 0.62, 0]],
    [gold, turned([[0.2, 0.44], [0.238, 0.45, 0.01], [0.238, 0.52, 0.02], [0.2, 0.53]], 48)],
    [black, turned([[0, -0.62], [0.082, -0.62, 0.02], [0.094, -0.5, 0.05], [0.125, 0.1, 0.1], [0.2, 0.44, 0.04], [0, 0.45]], 48)],
    [steel, turned([[0.085, -0.62], [0.09, -0.66, 0.02], [0.05, -0.7, 0.01], [0, -0.7]], 32)],
    [cream, box(0.05, 0.13, 0.03, 0.012), [0, 0.2, 0.142], [0.2, 0, 0]],
    [claret, turned([[0.128, -0.14], [0.148, -0.14, 0.01], [0.156, 0.03, 0.01], [0.136, 0.03]], 40)],
  ]);
  head.position.set(0, 1.06, 0);
  head.rotation.set(0.42, 0, 0.34);
  mic.add(head);

  await rest();

  /* ---------- the plant ---------- */
  const glaze = enamel("#a9cde2", { roughness: 0.5 });
  const plant = build([
    [glaze, turned([[0, 0.07], [0.27, 0.07, 0.03], [0.32, 0.2, 0.1], [0.385, 0.5, 0.05], [0.4, 0.5, 0.01], [0.42, 0.52, 0.014], [0.42, 0.6, 0.02], [0.375, 0.61, 0.014], [0.36, 0.5], [0, 0.5]], 64)],
    [glaze, turned([[0, 0], [0.34, 0, 0.02], [0.42, 0.06, 0.02], [0.4, 0.075, 0.01], [0.33, 0.04, 0.02], [0, 0.04]], 64)],
    [paint("#3a2218", 1, { bumpMap: scratches, bumpScale: 4 }), new CircleGeometry(0.37, 40), [0, 0.535, 0], [-Math.PI / 2, 0, 0]],
  ]);
  const greens = ["#1c5c2c", "#2b8a43", "#3fae5c", "#6fcf7d", "#a6e3a0"].map((c) => paint(c, 0.5, { side: DoubleSide }));
  const square = box(0.215, 0.215, 0.03, 0.028, 2);
  // The corner is the stalk's end, so each leaf turns and grows from there.
  square.rotateZ(Math.PI / 4).translate(0, 0.15, 0);
  const stalk = paint("#4d7a3c", 0.7);
  /** Where a stem starts, bends and ends, and where along it the leaves are. The ones after the bar grow later. */
  const stems = ([
    [[0, 0, 0], [0.03, 0.62, 0.02], [-0.03, 1.36, 0.04], 6, 3],
    [[0.09, 0, 0.05], [0.2, 0.5, 0.1], [0.58, 0.98, 0.14], 5, 3],
    [[-0.1, 0, 0.04], [-0.2, 0.5, 0.12], [-0.62, 0.86, 0.16], 5, 3],
    [[0.05, 0, -0.08], [0.16, 0.6, -0.06], [0.32, 1.22, -0.08], 4, 3],
    [[-0.06, 0, -0.08], [-0.16, 0.6, -0.05], [-0.36, 1.18, -0.02], 4, 3],
  ] as [At, At, At, number, number][]).map(([a, b, c, now, later], s) => {
    const curve = new CatmullRomCurve3([a, b, c].map((p) => new Vector3(...p)));
    const stem = new Group();
    stem.position.y = 0.53;
    const tube = new Mesh(new TubeGeometry(curve, 24, 0.017, 7), stalk);
    tube.castShadow = tube.receiveShadow = true;
    stem.add(tube);
    const leaves = Array.from({ length: now + later }, (_, i) => {
      // The first is at the tip and the next ones go down the two sides in turn. Later ones fill the gaps.
      const t = i < now ? 1 - (i / now) * 0.68 : 0.93 - ((i - now) / later) * 0.68;
      const side = (i + s) % 2 ? 1 : -1;
      const m = new Mesh(square, greens[(i * 2 + s * 3) % 5]);
      m.castShadow = m.receiveShadow = true;
      m.position.copy(curve.getPoint(t));
      const lean = i === 0 ? (c[0] - b[0]) * -0.9 : -side * (0.95 + ((i * 7 + s) % 5) * 0.08);
      m.rotation.set(0.28 + ((i * 5 + s) % 4) * 0.09, side * (0.18 + ((i * 3 + s) % 4) * 0.12), lean, "ZYX");
      m.userData.size = 1.06 - ((i * 3 + s) % 4) * 0.09;
      m.scale.setScalar(i < now ? m.userData.size : 0.0001);
      m.visible = i < now;
      stem.add(m);
      return m;
    });
    plant.add(stem);
    return { stem, leaves, later: leaves.slice(now) };
  });
  // One on each stem in turn, so it fills out evenly.
  const buds = [0, 1, 2].flatMap((i) => [2, 0, 1, 4, 3].map((s) => stems[s].later[i]));

  await rest();

  /* ---------- the rover ---------- */
  const foil = metal("#ffcf72", null, { roughness: 0.3, bumpMap: crumple(), bumpScale: 2.2 });
  const white = paint("#f1ece4", 0.45);
  const dark = paint("#2b282c", 0.8);
  const lens = new MeshPhysicalMaterial({ color: "#0c1a2c", roughness: 0.08, clearcoat: 1 });
  const rover = build([
    [foil, box(0.92, 0.2, 0.46, 0.04), [0, 0.4, 0]],
    [white, box(1, 0.07, 0.54, 0.025), [0, 0.53, 0]],
    [new MeshStandardMaterial({ map: cells(), roughness: 0.22, metalness: 0.3 }), new PlaneGeometry(0.72, 0.5), [-0.12, 0.571, 0], [-Math.PI / 2, 0, 0]],
    ...[-1, 1].flatMap((s): Placed[] => [
      [white, box(0.24, 0.13, 0.05, 0.02), [0.2, 0.42, s * 0.235]],
      [claret, box(0.05, 0.05, 0.02, 0.008), [0.25, 0.42, s * 0.262]],
    ]),
    [steel, rod([0.36, 0.55, 0.05], [0.36, 0.98, 0.05], 0.022)],
    [white, box(0.16, 0.14, 0.3, 0.035), [0.38, 1.04, 0.05]],
    [lens, new SphereGeometry(0.046, 20, 14), [0.452, 1.045, 0.13]],
    [lens, new SphereGeometry(0.046, 20, 14), [0.452, 1.045, -0.03]],
    [lens, new SphereGeometry(0.032, 18, 12), [0.4, 1.05, 0.196]],
    [steel, rod([-0.36, 0.55, -0.12], [-0.36, 0.76, -0.12], 0.016)],
    [gold, turned([[0, 0], [0.09, 0.02, 0.03], [0.165, 0.075], [0.158, 0.082], [0.085, 0.034, 0.03], [0, 0.016]], 36), [-0.36, 0.77, -0.12], [0.75, 0, -0.3]],
    [steel, rod([-0.36, 0.77, -0.12], [-0.32, 0.88, -0.02], 0.009)],
    ...[-1, 1].flatMap((s): Placed[] => [
      [dark, rod([0.02, 0.38, s * 0.27], [0.4, 0.2, s * 0.29], 0.026)],
      [dark, rod([0.02, 0.38, s * 0.27], [-0.2, 0.3, s * 0.29], 0.026)],
      [dark, rod([-0.2, 0.3, s * 0.29], [-0.4, 0.17, s * 0.29], 0.024)],
      [dark, rod([-0.2, 0.3, s * 0.29], [0, 0.17, s * 0.29], 0.024)],
      [gold, new SphereGeometry(0.036, 16, 12), [0.02, 0.38, s * 0.285]],
      [gold, new SphereGeometry(0.03, 16, 12), [-0.2, 0.3, s * 0.3]],
    ]),
  ]);
  const wheel = 0.165;
  const BIG = 1.22;
  const tyre: Placed[] = [
    [dark, turned([[0.1, -0.075], [wheel - 0.02, -0.075, 0.015], [wheel - 0.012, 0, 0.05], [wheel - 0.02, 0.075, 0.015], [0.1, 0.075]], 36), [0, 0, 0], [Math.PI / 2, 0, 0]],
    [steel, new CylinderGeometry(0.108, 0.108, 0.11, 30), [0, 0, 0], [Math.PI / 2, 0, 0]],
    [gold, new SphereGeometry(0.042, 16, 12), [0, 0, 0.055]],
    [gold, new SphereGeometry(0.042, 16, 12), [0, 0, -0.055]],
    ...Array.from({ length: 5 }, (_, i): Placed => [dark, box(0.03, 0.19, 0.126, 0.008, 1), [0, 0, 0], [0, 0, (i / 5) * Math.PI]]),
    ...Array.from({ length: 16 }, (_, i): Placed => {
      const a = (i / 16) * Math.PI * 2;
      return [dark, box(0.03, 0.026, 0.15, 0.007, 1), [Math.cos(a) * (wheel - 0.012), Math.sin(a) * (wheel - 0.012), 0], [0, 0, a]];
    }),
  ];
  const one = build(tyre);
  const wheels = [-0.4, 0, 0.4].flatMap((x) =>
    [-1, 1].map((s) => {
      const w = one.clone();
      w.position.set(x, wheel, s * 0.33);
      rover.add(w);
      return w;
    })
  );

  rover.scale.setScalar(BIG);

  await rest();

  /* ---------- the lamp ---------- */
  const elbow: At = [0.42, 1.22, 0];
  const neck: At = [-0.66, 2.24, 0.06];
  const arm = (a: At, b: At, gap: number): Placed[] => [-1, 1].map((s) => [gold, rod([a[0], a[1], a[2] + s * gap], [b[0], b[1], b[2] + s * gap], 0.022)]);
  const coil = (a: At, b: At, turns: number, r: number) => {
    const from = new Vector3(...a), way = new Vector3(...b).sub(from);
    const side = new Vector3(0, 0, 1), other = side.clone().cross(way).normalize();
    const points = Array.from({ length: turns * 10 + 1 }, (_, i) => {
      const t = i / (turns * 10), at = t * turns * Math.PI * 2;
      return from.clone().addScaledVector(way, t).addScaledVector(side, Math.cos(at) * r).addScaledVector(other, Math.sin(at) * r);
    });
    return new TubeGeometry(new CatmullRomCurve3(points), turns * 12, 0.0085, 6);
  };
  const lamp = build([
    [claret, turned([[0, 0.13], [0.12, 0.13, 0.03], [0.4, 0.075, 0.06], [0.44, 0.04, 0.03], [0.44, 0], [0, 0]], 72)],
    [gold, turned([[0.07, 0.12], [0.07, 0.2, 0.02], [0, 0.2]], 28)],
    [gold, new CylinderGeometry(0.055, 0.055, 0.2, 28), [0, 0.22, 0], [Math.PI / 2, 0, 0]],
    ...arm([0, 0.22, 0], elbow, 0.055),
    ...arm(elbow, neck, 0.055),
    [claret, new CylinderGeometry(0.075, 0.075, 0.17, 32), elbow, [Math.PI / 2, 0, 0]],
    [gold, new SphereGeometry(0.045, 18, 12), [elbow[0], elbow[1], 0.085]],
    [steel, coil([0.06, 0.4, 0], [0.24, 0.81, 0], 17, 0.03)],
    [steel, coil([0.27, 1.36, 0], [-0.1, 1.71, 0.02], 17, 0.03)],
    [black, pipe([[0.3, 0.05, -0.1], [0.55, 0.03, -0.18], [0.72, 0.022, -0.32], [0.86, 0.022, -0.6]], 0.016, 30, 8)],
  ]);
  const hood = new Group();
  const bulb = new MeshStandardMaterial({ color: "#fff3dc", emissive: "#ffd9a0", emissiveIntensity: 0, roughness: 0.4 });
  const lining = paint("#fbf1df", 0.5, { emissive: new Color("#ffb868"), emissiveIntensity: 0 });
  // Built hanging straight down from the neck.
  const shade = build([
    [claret, turned([[0, 0.12], [0.085, 0.12, 0.03], [0.11, 0.05, 0.03], [0.12, -0.08, 0.04], [0.2, -0.17, 0.09], [0.36, -0.4, 0.12], [0.41, -0.62, 0.05], [0.425, -0.63]], 72)],
    [gold, new TorusGeometry(0.421, 0.013, 10, 72), [0, -0.632, 0], [Math.PI / 2, 0, 0]],
    [gold, turned([[0.03, 0.18], [0.045, 0.17, 0.01], [0.045, 0.12, 0.01], [0, 0.12]], 24)],
  ]);
  const inside = new Mesh(turned([[0.415, -0.63], [0.4, -0.62, 0.02], [0.35, -0.4, 0.12], [0.19, -0.185, 0.08], [0, -0.12]], 56, true), lining);
  const globe = new Mesh(new SphereGeometry(0.14, 28, 20), bulb);
  globe.position.y = -0.4;
  hood.add(shade, inside, globe);
  hood.position.set(...neck);
  lamp.add(hood);

  const thing = (id: string, group: Group, x: number, z: number, yaw: number, foot: [number, number], reach: [number, number, number], fall: number): Thing => ({ id, group, x, z, yaw, foot, reach, fall });
  const all = [
    thing("photo", frame, -5.2, 0.62, 0.16, [1.3, 0.1], [-1.31, 1.31, ih + rim * 2], 0.16),
    thing("books", books, -2.72, 0.68, 0.1, [0.75, 0.5], [-0.88, 0.88, pile + 0.02], 0.12),
    thing("trophy", trophy, -1.18, 0.72, -0.1, [0.36, 0.28], [-0.6, 0.6, 1.36], 1.45),
    thing("mic", mic, 0.02, 0.62, 0.1, [0.34, 0.34], [-0.42, 0.34, 1.98], 1.35),
    thing("plant", plant, 2.22, 0.72, 0, [0.32, 0.32], [-0.74, 0.7, 1.98], 0.5),
    thing("rover", rover, 3.72, 1.6, 0, [0.55, 0.37], [-0.72, 0.72, 1.38], 0.7),
    thing("lamp", lamp, 5.72, 0.7, 0.12, [0.4, 0.4], [-1.1, 0.5, 2.42], 0.3),
  ];
  return { all, window, glass, volumes, stems, buds, greens, wheels, wheel: wheel * BIG, head, hood, bulb, lining };
}

/** The shelf itself, long enough for any screen. */
export function makeShelf() {
  const top = wood([84, 46, 30], [176, 116, 72], [5, 1]);
  const edge = { map: top.map.clone(), height: top.height.clone() };
  for (const t of [edge.map, edge.height]) {
    t.repeat.set(5, 0.22);
    t.offset.set(0.37, 0.3);
  }
  const board = (t: typeof top, colour = "#ffffff") => new MeshStandardMaterial({ color: colour, map: t.map, bumpMap: t.height, bumpScale: 1.4, roughness: 0.62 });
  const side = board(edge, "#ece4de");
  const plank = new Mesh(new RoundedBoxGeometry(34, 0.2, 2.15, 4, 0.045), [side, side, board(top), side, side, side]);
  plank.position.set(0, -0.1, 1.075);
  plank.castShadow = plank.receiveShadow = true;
  return plank;
}

