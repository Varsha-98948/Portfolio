import type Matter from "matter-js";
import { SELECTED_PROJECTS, SKILL_GROUPS, projectsUsing } from "../../../data/portfolio";
import { FLIGHT_EVENT, type Flight } from "../../../lib/aion/flight";
import { LOOKS, drawFace, drawShadow, shade, shortName, textWidth, type Look, type Point } from "./art";
import { buildWall, type Brick, type Wall } from "./pack";

/** How far away the wall is, seen from the front of the blocks: things there look this much smaller. */
const WALL = 0.9;
/** Pixels and milliseconds after which a press turns into picking the block up. */
const SLOP = 6;
const HOLD = 190;
const FASTEST = 40;
/** The front of a shelf, with the names of the groups on it. */
const EDGE = 23;
/** What only blocks that nobody has thrown bump into. */
const FENCE = 2;
const LEARNING = SKILL_GROUPS.length - 1;
/** Steps of light on the sides of a block. */
const STEPS = 12;

interface Glide {
  from: Point & { a: number };
  to: Point & { a: number };
  /** Milliseconds, negative while it waits for its turn. */
  t: number;
  begun: boolean;
  time: number;
  high: number;
  /** Stops just above its place and drops in. */
  snap: boolean;
  done?: () => void;
}
interface Block {
  id: string;
  group: number;
  kind: "plank" | "cube";
  /** Its size on the grid and in pixels. */
  brick: Brick;
  w: number;
  h: number;
  x: number;
  y: number;
  a: number;
  body: Matter.Body | null;
  /** Part of the tower on the plate, or of a tidy pile. */
  set: boolean;
  glide: Glide | null;
  /** Has come in from above. */
  inside: boolean;
  thrown: number;
  bumped: number;
  lift: number;
  dim: number;
  press: number;
  squash: number;
  face: HTMLCanvasElement;
  soft: { canvas: HTMLCanvasElement; pad: number };
  el: HTMLElement;
  /** The transform its button has now. */
  at: string;
}

export interface Options {
  stage: HTMLElement;
  room: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** The light on the wall. */
  pool: HTMLElement;
  /** What is written on the front of the plate, and where the picture comes up behind the tower. */
  sign: HTMLElement;
  rise: HTMLElement;
  buttons: Map<string, HTMLElement>;
  titles: Map<string, HTMLElement>;
  /** The lowest point of what is written on the wall above the plate. */
  under: () => number;
  physics: typeof Matter | null;
  still: boolean;
  dark: boolean;
  onTidy: (tidy: boolean) => void;
  /** The last block is in, or the tower is down. */
  onBuilt: (slug: string | null) => void;
}

export const toolsOf = (slug: string) =>
  SKILL_GROUPS.flatMap((g) => g.items).filter((s) => projectsUsing(s).some((p) => p.slug === slug));

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const between = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/**
 * The room full of blocks. They fall in, can be thrown, and stand up again as a tower or in tidy piles.
 * Everything is painted on one canvas; the buttons lie on top of it, unseen, and follow the blocks.
 */
export function createToybox(o: Options) {
  const { stage, front, room, physics: M, still } = o;
  const ctx = front.getContext("2d")!;
  let look: Look = o.dark ? LOOKS.dark : LOOKS.light;
  let sides: string[][] = [];
  let W = 0, H = 0, grid = 20, floor = 0, sharp = 1;
  let wide = true;
  /** How much smaller the back of a block looks than its front. */
  let back = 0.963;
  const eye = { x: 0, y: 0 };
  const plate = { x: 0, w: 0, h: 0, y: 0, to: 0, up: 0 };
  let shelves: { x: number; y: number; w: number }[] = [];
  let shelf = 0;

  const blocks: Block[] = [];
  let tidy = still || !M;
  let project: string | null = null;
  let chosen = "";
  let over: HTMLElement | null = null;
  let hinted: Set<string> | null = null;
  let started = false;
  /** Someone is here before everything is ready. */
  let eager = false;
  let ready = false;
  let queue: Block[] = [];
  /** A project asked for before the blocks had come in. */
  let first: string | null = null;
  let wait = 0;
  let later: { t: number; run: () => void }[] = [];

  let frame = 0, last = 0, calm = 0;
  let drawn = 0;
  let seen = false, gone = false, dirty = true;
  const lamp = { x: 0, y: 0, tx: 0, ty: 0 };

  const engine = M?.Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 6, gravity: { x: 0, y: 1, scale: 0.0017 } });
  let walls: Matter.Body[] = [];
  /** Comes up out of the floor, and lifts whatever stands on it. */
  let lifted: Matter.Body | null = null;
  /** Keeps the pile off the plate while there is a tower on it. Only what is thrown gets past. */
  let fence: Matter.Body | null = null;
  let held: { b: Block; pull: Matter.Constraint; id: number } | null = null;
  let press: { b: Block; id: number; x: number; y: number; timer: number } | null = null;
  let fall: Point | null = null;

  /* ---------- sizes and places ---------- */

  const left = () => (wide ? plate.x : W);
  const toolset = () => (project ? toolsOf(project) : []);

  const measure = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    sharp = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    wide = W >= 1100;
    grid = wide ? (W > 1700 && H > 700 ? 22 : H < 600 ? 18 : 20) : W < 350 || (W < 600 && H < 660) ? 9 : W < 600 ? 10 : 14;
    back = wide ? 0.963 : 0.972;
    floor = H - (wide ? 24 : 14);
    eye.x = W / 2;
    eye.y = -H * 0.12;
    const edge = wide ? Math.max(28, Math.min(64, W * 0.044), (W - 1400) / 2) : 0;
    plate.w = wide ? between(Math.round((W * 0.35) / grid), 22, 27) * grid : W;
    plate.h = wide ? Math.round(grid * 2.3) : 34;
    plate.x = wide ? W - edge - plate.w : 0;
    Object.assign(o.sign.style, { left: `${plate.x.toFixed(1)}px`, width: `${plate.w}px`, height: `${plate.h}px` });
    front.width = Math.round(W * sharp);
    front.height = Math.round(H * sharp);
    if (!blocks.length || !lamp.x) {
      lamp.x = lamp.tx = W * (wide ? 0.42 : 0.45);
      lamp.y = lamp.ty = H * 0.3;
    }
  };

  /** The plate stands on the floor. On a narrow screen it is a shelf, as low as the pile under it allows. */
  const plateAt = (slug: string | null) => {
    if (wide) return floor;
    const away = slug ? toolsOf(slug) : [];
    const pile = blocks.reduce((n, b) => (away.includes(b.id) ? n : n + b.w * b.h), 0) / (W * 0.74);
    // Only a tower needs room above the shelf.
    return Math.max(o.under() + plate.h + (slug ? 96 : 26), Math.round(floor - pile - (W < 600 ? 50 : 60) - plate.h));
  };
  const showPlate = () => (o.sign.style.transform = `translateY(${(plate.y - plate.h).toFixed(1)}px)`);

  const shape = (id: string, group: number) => {
    const high = grid * (wide ? 2 : 3);
    const cube = wide && shortName(id).length <= 5;
    if (cube) return { kind: "cube" as const, brick: { id, w: 4, h: 4 } };
    const inner = high * 0.52 + high * 0.18 + textWidth(shortName(id), high * 0.5);
    const w = (inner + high * (group === LEARNING ? 0.95 : 0.5)) / grid;
    // Few different lengths, so the towers come out flush.
    return { kind: "plank" as const, brick: { id, w: wide ? Math.ceil(w / 2) * 2 : Math.ceil(w), h: wide ? 2 : 3 } };
  };

  const paint = (b: Block) => {
    b.face = drawFace(b.id, b.w, b.h, look.paint[b.group], b.kind, b.group === LEARNING, Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
    b.soft = drawShadow(b.w, b.h, wide ? 22 : 14);
  };
  const paintRoom = () => {
    look = o.dark ? LOOKS.dark : LOOKS.light;
    sides = [...look.paint, look.plate].map((p) => Array.from({ length: STEPS + 1 }, (_, i) => shade(p.face, -0.62 + (i / STEPS) * 0.92)));
    drawRoom();
  };
  const paintAll = () => {
    paintRoom();
    blocks.forEach(paint);
  };

  const make = () => {
    SKILL_GROUPS.forEach((g, group) =>
      g.items.forEach((id) => {
        const el = o.buttons.get(id);
        if (!el) return;
        const { kind, brick } = shape(id, group);
        blocks.push({
          id, group, kind, brick, el, w: brick.w * grid, h: brick.h * grid, x: W / 2, y: -300, a: 0, body: null, set: false, glide: null,
          inside: false, thrown: 0, bumped: 0, lift: 0, dim: 0, press: 0, squash: 0, face: front, soft: { canvas: front, pad: 0 }, at: "",
        });
      })
    );
    fitButtons();
  };
  const fitButtons = () => {
    for (const b of blocks) {
      b.el.style.width = `${Math.max(44, b.w)}px`;
      b.el.style.height = `${Math.max(44, b.h)}px`;
    }
  };

  const bricksOf = (list: Block[]) => list.map((b) => b.brick);
  const place = (wall: Wall, b: Block, x: number, ground: number) => {
    const at = wall.at[b.id];
    return { x: x + (at.x + b.brick.w / 2) * grid, y: ground - (at.y + b.brick.h / 2) * grid, a: 0 };
  };

  const towerOf = (slug: string) => {
    const list = blocks.filter((b) => toolsOf(slug).includes(b.id));
    const top = plateAt(slug) - plate.h;
    const room = top - o.under() - 12;
    const most = Math.floor(plate.w / grid) - (wide ? 2 : 1);
    const wall = buildWall(bricksOf(list), Math.round(most * 0.74), most, Math.max(wide ? 4 : 3, Math.floor((room * 0.4) / grid)));
    return { list, wall, top, room };
  };
  /** The tower for a project, and where its picture goes. */
  const towerFor = (slug: string) => {
    const { list, wall, top, room } = towerOf(slug);
    const x = plate.x + (plate.w - wall.w * grid) / 2;
    // Over the tower if there is room, or else partly behind it.
    const high = Math.min(Math.max(room - Math.min(...wall.tops) * grid, wide ? 230 : Math.min(150, room)), wide ? 330 : 230, ((plate.w - grid * 2) / 16) * 10);
    const base = Math.min(Math.min(...wall.tops) * grid, room - high);
    Object.assign(o.rise.style, { left: `${(plate.x + plate.w / 2 - high * 0.8).toFixed(1)}px`, width: `${(high * 1.6).toFixed(1)}px`, height: `${(top - 6).toFixed(1)}px`, paddingBottom: `${Math.max(0, base - 5).toFixed(1)}px` });
    return { list, spots: new Map(list.map((b) => [b, place(wall, b, x, top)])) };
  };

  /** Six neat piles by group. On a narrow screen they stand on shelves. */
  const pilesFor = () => {
    const spots = new Map<Block, Point & { a: number }>();
    const groups = SKILL_GROUPS.map((g, i) => blocks.filter((b) => b.group === i));
    const titles: { x: number; y: number }[] = [];
    shelves = [];
    if (wide) {
      const margin = Math.max(28, Math.min(64, W * 0.044), (W - 1400) / 2);
      const gap = grid * 1.8;
      let walls: Wall[] = [];
      for (let high = 8; high < 40; high += 2) {
        walls = groups.map((list) => {
          const area = list.reduce((n, b) => n + b.brick.w * b.brick.h, 0);
          const w = Math.max(6, Math.ceil(area / high));
          return buildWall(bricksOf(list), w - 1, w + 3, high);
        });
        const all = walls.reduce((n, w) => n + w.w * grid, 0) + gap * (walls.length - 1);
        if (all <= W - margin * 2 && Math.max(...walls.map((w) => w.h)) * grid < floor - 220) break;
      }
      const spare = (W - margin * 2 - walls.reduce((n, w) => n + w.w * grid, 0)) / (walls.length - 1);
      let x = margin;
      walls.forEach((wall, i) => {
        for (const b of groups[i]) spots.set(b, place(wall, b, x, floor));
        titles.push({ x, y: floor - wall.h * grid });
        x += wall.w * grid + spare;
      });
    } else {
      const rows = W < 600 ? [[0], [1], [2], [3], [4, 5]] : [[0, 1, 2], [3, 4, 5]];
      const margin = 14;
      const gap = 14;
      let ground = floor - EDGE;
      // From the floor up, so the last groups stand lowest.
      for (const row of [...rows].reverse()) {
        const each = [[1], [0.62, 0.38], row[0] ? [0.38, 0.36, 0.26] : [0.29, 0.33, 0.38]][row.length - 1];
        const all = W - margin * 2 - gap * (row.length - 1);
        let x = margin;
        let high = 0;
        row.forEach((i, n) => {
          const width = Math.floor((all * each[n]) / grid);
          const wall = buildWall(bricksOf(groups[i]), Math.round(width * 0.8), width, W < 600 ? 9 : 15);
          for (const b of groups[i]) spots.set(b, place(wall, b, x, ground));
          titles[i] = { x, y: ground + EDGE / 2 };
          high = Math.max(high, wall.h * grid);
          x += all * each[n] + gap;
        });
        shelves.push({ x: 6, y: ground, w: W - 12 });
        ground -= high + EDGE + (W < 600 ? (H < 660 ? 14 : 16) : 34);
      }
    }
    SKILL_GROUPS.forEach((g, i) => {
      const el = o.titles.get(g.title);
      if (el) el.style.transform = `translate(${titles[i].x.toFixed(1)}px, ${titles[i].y.toFixed(1)}px)`;
    });
    return spots;
  };

  /** What isn't in the tower, out of the way in one low wall. */
  const restFor = (list: Block[]) => {
    const from = wide ? Math.max(28, Math.min(64, W * 0.044), (W - 1400) / 2) : 12;
    const most = Math.floor((left() - from - (wide ? grid * 2 : 12)) / grid);
    const wall = buildWall(bricksOf(list), Math.round(most * 0.86), most, 0, 40);
    return new Map(list.map((b) => [b, place(wall, b, from + ((most - wall.w) * grid) / 2, floor)]));
  };

  /* ---------- in and out of the physics ---------- */

  const wakeAll = () => {
    calm = 0;
    if (M && engine) for (const b of blocks) if (b.body && !b.body.isStatic) M.Sleeping.set(b.body, false);
  };
  const takeOut = (b: Block) => {
    if (!M || !engine || !b.body) return;
    M.Composite.remove(engine.world, b.body);
    b.body = null;
    wakeAll();
  };
  const letGo = (b: Block, vx = 0, vy = 0, spin = 0) => {
    if (!M || !engine) return;
    takeOut(b);
    b.set = false;
    b.glide = null;
    b.body = M.Bodies.rectangle(b.x, b.y, b.w, b.h, { angle: b.a, friction: 0.5, frictionStatic: 0.9, frictionAir: 0.008, restitution: 0.24, density: 0.0012, slop: 0.04, sleepThreshold: 40 });
    M.Body.setVelocity(b.body, { x: vx, y: vy });
    M.Body.setAngularVelocity(b.body, spin);
    M.Composite.add(engine.world, b.body);
    calm = 0;
  };
  const fix = (b: Block) => {
    b.set = true;
    if (!M || !engine || tidy || !wide) return;
    takeOut(b);
    b.body = M.Bodies.rectangle(b.x, b.y, b.w, b.h, { isStatic: true, label: "tower" });
    M.Composite.add(engine.world, b.body);
  };
  const buildWalls = () => {
    if (!M || !engine) return;
    for (const w of walls) M.Composite.remove(engine.world, w);
    const solid = { isStatic: true, friction: 0.7 };
    walls = [
      M.Bodies.rectangle(W / 2, floor + 200, W + 1200, 400, solid),
      M.Bodies.rectangle(-194, floor / 2, 400, floor * 6, solid),
      M.Bodies.rectangle(W + 194, floor / 2, 400, floor * 6, solid),
    ];
    lifted = wide ? M.Bodies.rectangle(plate.x + plate.w / 2, floor + plate.h * (0.5 - plate.up), plate.w, plate.h, solid) : null;
    if (lifted) walls.push(lifted);
    M.Composite.add(engine.world, walls);
  };

  const setFence = () => {
    if (!M || !engine) return;
    const wanted = wide && !tidy && !!project;
    if (wanted === !!fence) return;
    if (fence) M.Composite.remove(engine.world, fence);
    fence = wanted ? M.Bodies.rectangle(plate.x + 6, floor / 2, 24, floor * 6, { isStatic: true, friction: 0.1, collisionFilter: { category: FENCE } }) : null;
    if (fence) M.Composite.add(engine.world, fence);
    wakeAll();
  };

  const glide = (b: Block, to: Point & { a: number }, delay: number, time: number, high: number, snap = false, done?: () => void) => {
    // Already there.
    if (b.set && !b.glide && Math.hypot(b.x - to.x, b.y - to.y) < 1) return done?.();
    b.glide = { from: { x: b.x, y: b.y, a: b.a }, to, t: -delay, begun: false, time, high, snap, done };
    if (still) {
      takeOut(b);
      Object.assign(b, to);
      b.inside = true;
      b.glide = null;
      done?.();
    }
  };
  /** Over the pile and down again. */
  const throwBack = (b: Block, delay: number) => {
    b.set = false;
    const to = { x: b.w / 2 + 20 + Math.random() * (left() - b.w - 40), y: (wide ? H * 0.3 : plate.to + 40) + Math.random() * 50, a: b.a + (Math.random() - 0.5) * 3 };
    glide(b, to, delay, 420, 40, false, () => letGo(b, (Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 0.12));
  };

  /** Everything stands where it is, but from now on it can fall. */
  const loosen = () => {
    const was = tidy;
    tidy = false;
    later = [];
    for (const b of blocks) {
      b.glide = null;
      if (!b.body || b.body.isStatic) letGo(b);
    }
    if (project) {
      project = null;
      plate.to = plateAt(null);
      o.onBuilt(null);
    }
    if (was) o.onTidy(false);
    showTitles();
  };
  const topple = (vx: number, vy: number) => {
    for (const b of blocks)
      if (b.set || b.glide) letGo(b, vx * (0.5 + Math.random() * 0.6), vy * 0.4 - Math.random() * 4, (Math.random() - 0.5) * 0.2);
    later = [];
    project = null;
    plate.to = plateAt(null);
    showTitles();
    o.onBuilt(null);
    wake();
  };

  const showTitles = () => {
    setFence();
    stage.toggleAttribute("data-tidy", tidy && !project && started);
  };

  /* ---------- the four things it can be asked ---------- */

  const settleTidy = () => {
    queue = [];
    first = null;
    const list = toolset();
    if (project) {
      const tower = towerFor(project);
      const rest = restFor(blocks.filter((b) => !list.includes(b.id)));
      let n = 0;
      for (const [b, to] of rest) glide(b, to, n++ * 9, 560, 30, false, () => (b.set = true));
      raise(tower);
    } else {
      const piles = pilesFor();
      let n = 0;
      for (const [b, to] of piles) glide(b, to, n++ * 14, 620, 46, false, () => (b.set = true));
    }
    showTitles();
    wake();
  };

  const raise = ({ list, spots }: ReturnType<typeof towerFor>) => {
    const slug = project;
    const order = [...list].sort((a, b) => spots.get(b)!.y + b.h / 2 - spots.get(a)!.y - a.h / 2 || spots.get(a)!.x - spots.get(b)!.x);
    let left = order.length;
    const step = Math.min(110, 1300 / order.length);
    order.forEach((b, i) =>
      glide(b, spots.get(b)!, 160 + i * step, 640, 70, true, () => {
        fix(b);
        if (--left || project !== slug) return;
        lamp.tx = plate.x + plate.w * 0.4;
        lamp.ty = plate.to - plate.h - (wide ? 250 : 130);
        if (still) o.onBuilt(slug);
        else later.push({ t: 140, run: () => o.onBuilt(slug) });
      })
    );
  };

  const build = (slug: string | null) => {
    const was = toolset();
    project = slug;
    plate.to = plateAt(slug);
    later = [];
    hinted = null;
    if (!started) return start();
    drop();
    first = null;
    if (tidy) return settleTidy();
    const next = toolset();
    queue = queue.filter((b) => !next.includes(b.id));
    let n = 0;
    for (const b of blocks) {
      const inTower = b.set || (b.glide && was.includes(b.id));
      if (inTower && !next.includes(b.id)) throwBack(b, n++ * 35);
      else if (inTower && b.body?.isStatic) takeOut(b);
    }
    if (slug) {
      // Whatever lies on the plate makes room.
      if (wide)
        for (const b of blocks)
          if (b.body && !next.includes(b.id) && b.body.bounds.max.x > plate.x - 10) throwBack(b, n++ * 25);
      raise(towerFor(slug));
    }
    showTitles();
    wake();
  };

  const setTidy = (to: boolean) => {
    if (!M || still) return;
    drop();
    tidy = to;
    later = [];
    if (!started) return start();
    if (to) {
      settleTidy();
      return;
    }
    if (project) {
      const list = toolset();
      for (const b of blocks)
        if (!list.includes(b.id)) letGo(b, (Math.random() - 0.5) * 7, -4 - Math.random() * 7, (Math.random() - 0.5) * 0.3);
        else if (!b.glide) fix(b);
    } else for (const b of blocks) letGo(b, (Math.random() - 0.5) * 9, -4 - Math.random() * 9, (Math.random() - 0.5) * 0.35);
    showTitles();
    wake();
  };

  const start = () => {
    if (started) return;
    eager = true;
    if (!ready) return;
    started = true;
    if (tidy) return settleTidy();
    first = project;
    queue = [...blocks].sort(() => Math.random() - 0.5);
    wake();
  };

  /* ---------- drawing ---------- */

  const far = (p: Point, k: number) => ({ x: eye.x + (p.x - eye.x) * k, y: eye.y + (p.y - eye.y) * k });

  function drawRoom() {
    room.width = front.width;
    room.height = front.height;
    const c = room.getContext("2d")!;
    c.scale(sharp, sharp);
    const foot = far({ x: 0, y: floor }, WALL).y;
    const boards = c.createLinearGradient(0, foot, 0, H);
    boards.addColorStop(0, look.floor[1]);
    boards.addColorStop(1, look.floor[0]);
    c.fillStyle = boards;
    c.fillRect(0, foot, W, H - foot);
    // Boards run towards the wall.
    c.strokeStyle = look.gap;
    c.lineWidth = 1.2;
    const apart = wide ? 128 : 74;
    for (let x = eye.x % apart - apart * 4; x < W + apart * 4; x += apart) {
      const a = far({ x, y: floor }, WALL);
      const b = far({ x, y: floor }, 1.04);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
    const high = wide ? 26 : 17;
    const strip = c.createLinearGradient(0, foot - high, 0, foot);
    strip.addColorStop(0, look.skirt[0]);
    strip.addColorStop(0.16, look.skirt[0]);
    strip.addColorStop(0.22, look.skirt[1]);
    strip.addColorStop(0.3, look.skirt[0]);
    strip.addColorStop(1, look.skirt[1]);
    c.fillStyle = strip;
    c.fillRect(0, foot - high, W, high);
    const dark = c.createLinearGradient(0, foot, 0, foot + 16);
    dark.addColorStop(0, "rgba(30, 8, 12, 0.4)");
    dark.addColorStop(1, "rgba(30, 8, 12, 0)");
    c.fillStyle = dark;
    c.fillRect(0, foot, W, 16);
  }

  const quad = (a: Point, b: Point, c: Point, d: Point) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  };

  /** How big a block looks: a little bigger in the hand, a little smaller when pressed in. */
  const near = (b: Block) => 1 + b.lift * 0.05 - b.press * 0.03;

  const drawSides = (b: Block) => {
    const k = near(b);
    const cos = Math.cos(b.a), sin = Math.sin(b.a);
    const w = (b.w / 2) * k - 0.5, h = (b.h / 2) * k - 0.5;
    const corners = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => ({ x: b.x + x * cos - y * sin, y: b.y + x * sin + y * cos }));
    for (let i = 0; i < 4; i++) {
      const p = corners[i];
      const q = corners[(i + 1) % 4];
      const nx = i === 0 ? sin : i === 1 ? cos : i === 2 ? -sin : -cos;
      const ny = i === 0 ? -cos : i === 1 ? sin : i === 2 ? cos : -sin;
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      if ((eye.x - mx) * nx + (eye.y - my) * ny <= 0) continue;
      const lx = lamp.x - mx, ly = lamp.y - 160 - my;
      const lit = ((lx * nx + ly * ny) / (Math.hypot(lx, ly) || 1) + 1) / 2;
      ctx.fillStyle = sides[b.group][Math.round(lit * STEPS)];
      const p2 = far(p, back), q2 = far(q, back);
      quad(p, q, q2, p2);
      // The far end lies in the shade of its neighbours.
      ctx.fillStyle = "rgba(30, 6, 16, 0.2)";
      quad({ x: (p.x + p2.x * 2) / 3, y: (p.y + p2.y * 2) / 3 }, { x: (q.x + q2.x * 2) / 3, y: (q.y + q2.y * 2) / 3 }, q2, p2);
    }
  };
  const drawFront = (b: Block) => {
    const k = near(b);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.a);
    ctx.scale(k * (1 + b.squash * 0.5), k * (1 - b.squash));
    ctx.drawImage(b.face, -b.w / 2, -b.h / 2, b.w, b.h);
    if (b.dim > 0.01) {
      ctx.fillStyle = o.dark ? `rgba(30, 9, 19, ${b.dim * 0.66})` : `rgba(226, 196, 140, ${b.dim * 0.66})`;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    }
    if (b.press > 0.01) {
      ctx.fillStyle = `rgba(40, 6, 18, ${b.press * 0.16})`;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    }
    if (b.id === chosen) {
      ctx.globalAlpha = Math.min(1, b.lift / 0.8);
      ctx.strokeStyle = look.ring;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-b.w / 2 - 1, -b.h / 2 - 1, b.w + 2, b.h + 2, 7);
      ctx.stroke();
    }
    ctx.restore();
  };
  const drawSoft = (b: Block, k: number, dx: number, dy: number, much: number) => {
    const p = far(b, k);
    ctx.save();
    ctx.globalAlpha = much;
    ctx.translate(p.x + dx, p.y + dy);
    ctx.rotate(b.a);
    const { canvas, pad } = b.soft;
    ctx.drawImage(canvas, (-b.w / 2 - pad) * k, (-b.h / 2 - pad) * k, (b.w + pad * 2) * k, (b.h + pad * 2) * k);
    ctx.restore();
  };

  /** A plank with a front, a top and whichever end faces the middle. */
  const slab = (x: number, y: number, w: number, h: number, face: string, tone: string[], deep: number) => {
    const a = { x, y }, b = { x: x + w, y };
    ctx.fillStyle = tone[STEPS];
    quad(a, b, far(b, deep), far(a, deep));
    const end = x + w < eye.x ? b : x > eye.x ? a : null;
    if (end) {
      ctx.fillStyle = tone[3];
      const low = { x: end.x, y: y + h };
      quad(end, low, far(low, deep), far(end, deep));
    }
    ctx.fillStyle = face;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.fillRect(x, y, w, 1.5);
    ctx.fillStyle = "rgba(40, 6, 16, 0.18)";
    ctx.fillRect(x, y + h - 5, w, 5);
  };

  const draw = () => {
    dirty = false;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const all = blocks.filter((b) => b.y > -b.w).sort((a, b) => b.y - a.y);
    const top = all.filter((b) => b.lift > 0.02).sort((a, b) => a.lift - b.lift);
    const flat = all.filter((b) => b.lift <= 0.02);
    const cast = (b: Point) => [between((b.x - lamp.x) * 0.045, -34, 34), between((b.y - lamp.y) * 0.05, 4, 30)] as const;

    if (shelf > 0.01) {
      ctx.globalAlpha = shelf;
      for (const s of shelves) {
        const shade = ctx.createLinearGradient(0, s.y + EDGE, 0, s.y + EDGE + 20);
        shade.addColorStop(0, `rgba(50, 14, 22, ${look.shadow})`);
        shade.addColorStop(1, "rgba(50, 14, 22, 0)");
        ctx.fillStyle = shade;
        ctx.fillRect(s.x + 4, s.y + EDGE, s.w - 8, 20);
      }
      ctx.globalAlpha = 1;
    }
    const [px] = cast({ x: plate.x + plate.w / 2, y: plate.y - plate.h });
    if (plate.up > 0.01) {
      ctx.fillStyle = `rgba(50, 12, 22, ${look.shadow * 0.55 * plate.up})`;
      if (wide) {
        const y = plate.y - plate.h * plate.up;
        const s = far({ x: plate.x, y }, WALL + 0.02);
        ctx.fillRect(s.x + px * 0.4, s.y, plate.w * (WALL + 0.02), plate.y - s.y - 14);
      } else {
        const under = ctx.createLinearGradient(0, plate.y, 0, plate.y + 30);
        under.addColorStop(0, `rgba(50, 12, 22, ${look.shadow * plate.up})`);
        under.addColorStop(1, "rgba(50, 12, 22, 0)");
        ctx.fillStyle = under;
        ctx.fillRect(0, plate.y, W, 30);
      }
    }
    for (const b of flat) drawSoft(b, WALL + 0.02, ...cast(b), look.shadow);

    if (shelf > 0.01) {
      ctx.globalAlpha = shelf;
      for (const s of shelves) slab(s.x, s.y, s.w, EDGE, look.plate.face, sides[sides.length - 1], back - 0.012);
      ctx.globalAlpha = 1;
    }
    if (plate.up > 0.01) {
      const h = plate.h * plate.up;
      if (!wide) ctx.globalAlpha = plate.up;
      slab(plate.x, plate.y - (wide ? h : plate.h), plate.w, wide ? h : plate.h, look.plate.face, sides[sides.length - 1], 0.925);
      ctx.globalAlpha = 1;
    }

    // Only a block in the hand comes out of the pile. Its sides would hide the names of the others.
    for (const b of all) if (b.lift < 1) drawSides(b);
    for (const b of flat) drawFront(b);
    for (const b of top) {
      drawSoft(b, 1, 5 * b.lift, 10 * b.lift, Math.min(1, b.lift) * 0.55);
      if (b.lift >= 1) drawSides(b);
      drawFront(b);
    }

    const dusk = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, Math.max(W * 0.72, H * 0.9));
    dusk.addColorStop(0, `rgba(${look.dusk}, 0)`);
    dusk.addColorStop(0.3, `rgba(${look.dusk}, ${look.far * 0.08})`);
    dusk.addColorStop(1, `rgba(${look.dusk}, ${look.far})`);
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, W, H);
  };
  /** Moves the buttons to their blocks. That is dear for the browser, so while things fly it happens less often. */
  const follow = () => {
    for (const b of blocks) {
      const w = Math.max(44, b.w), h = Math.max(44, b.h);
      const at = `translate(${(b.x - w / 2).toFixed(1)}px, ${(b.y - h / 2).toFixed(1)}px) rotate(${b.a.toFixed(3)}rad)`;
      if (at === b.at) continue;
      b.at = at;
      b.el.style.transform = at;
    }
  };
  const light = () => (o.pool.style.transform = `translate(${lamp.x.toFixed(1)}px, ${lamp.y.toFixed(1)}px)`);

  /* ---------- time ---------- */

  const toward = (from: number, to: number, dt: number, fast: number) => {
    if (Math.abs(to - from) < 0.004 || still) return to;
    return from + (to - from) * (1 - Math.exp(-dt * fast));
  };

  const step = (dt: number) => {
    if (!M || !engine) return;
    if (held) {
      wakeAll();
      M.Sleeping.set(held.b.body!, false);
    }
    const times = Math.max(1, Math.ceil(dt / 16.6));
    for (let i = 0; i < times; i++) M.Engine.update(engine, dt / times);
    let quickest = 0;
    for (const b of blocks) {
      const body = b.body;
      if (!body || body.isStatic) continue;
      const { x, y } = body.velocity;
      const fast = Math.hypot(x, y);
      if (fast > FASTEST) M.Body.setVelocity(body, { x: (x * FASTEST) / fast, y: (y * FASTEST) / fast });
      if (Math.abs(body.angularVelocity) > 0.4) M.Body.setAngularVelocity(body, Math.sign(body.angularVelocity) * 0.4);
      if (body.bounds.min.y > 0) b.inside = true;
      else if (b.inside && y < 0 && b !== held?.b) M.Body.setVelocity(body, { x, y: -y * 0.4 });
      if (body.position.y > floor + 60 || body.position.x < -60 || body.position.x > W + 60) {
        M.Body.setPosition(body, { x: between(body.position.x, b.w, W - b.w), y: 60 });
        M.Body.setVelocity(body, { x: 0, y: 0 });
      }
      b.x = body.position.x;
      b.y = body.position.y;
      b.a = body.angle;
      quickest = Math.max(quickest, fast, Math.abs(body.angularVelocity) * 60);
    }
    for (const b of blocks) if (b.thrown && b !== held?.b && performance.now() - b.thrown > 1600) {
      b.thrown = 0;
      if (b.body) b.body.collisionFilter.mask = 0xffffffff;
    }
    // A pile can tremble for ever, so once nothing really moves it is put to rest.
    calm = quickest < 0.35 && !held && !queue.length ? calm + dt : 0;
    if (calm > 700) for (const b of blocks) if (b.body && !b.body.isStatic) M.Sleeping.set(b.body, true);
  };

  const awake = () => blocks.some((b) => b.body && !b.body.isStatic && !b.body.isSleeping);

  const tick = (now: number) => {
    frame = 0;
    if (gone) return;
    const dt = last ? between(now - last, 1, 50) : 16;
    last = now;
    let busy = false;

    if (queue.length) {
      wait -= dt;
      while (wait <= 0 && queue.length) {
        wait += 38;
        const b = queue.pop()!;
        b.x = b.w / 2 + 24 + Math.random() * (left() - b.w - 48);
        b.y = -b.w * 0.6;
        b.a = (Math.random() - 0.5) * 0.9;
        letGo(b, (Math.random() - 0.5) * 4, 7, (Math.random() - 0.5) * 0.05);
      }
      if (!queue.length && first) later.push({ t: 1100, run: () => build(first) });
      busy = true;
    }
    if (later.length) {
      busy = true;
      for (const l of later) l.t -= dt;
      const ready = later.filter((l) => l.t <= 0);
      later = later.filter((l) => l.t > 0);
      for (const l of ready) l.run();
    }
    for (const b of blocks) {
      const g = b.glide;
      if (!g) continue;
      busy = true;
      g.t += dt;
      if (g.t < 0) continue;
      if (!g.begun) {
        g.begun = true;
        takeOut(b);
        b.set = false;
        g.from = { x: b.x, y: b.y, a: wrap(b.a - g.to.a) + g.to.a };
      }
      const p = Math.min(1, g.t / g.time);
      const way = g.snap ? Math.min(1, p / 0.84) : p;
      const e = ease(way);
      b.x = g.from.x + (g.to.x - g.from.x) * e;
      b.a = g.from.a + (g.to.a - g.from.a) * e;
      const above = g.snap ? 26 : 0;
      b.y = g.from.y + (g.to.y - above - g.from.y) * e - g.high * 4 * e * (1 - e);
      if (g.snap && p > 0.84) b.y += above * ((p - 0.84) / 0.16) ** 2;
      if (p < 1) continue;
      b.glide = null;
      b.inside = true;
      Object.assign(b, g.to);
      if (g.snap) b.squash = 0.12;
      g.done?.();
    }
    if (held || awake()) {
      step(dt);
      busy = true;
    }
    if (fall) {
      const { x, y } = fall;
      fall = null;
      topple(x, y);
    }

    const seconds = dt / 1000;
    const slide = (from: number, to: number, fast: number) => {
      const v = toward(from, to, seconds, fast);
      if (v !== from) busy = true;
      return v;
    };
    const list = toolset();
    const bright = hinted ?? (project && tidy ? new Set(list) : null);
    for (const b of blocks) {
      b.lift = slide(b.lift, held?.b === b ? 1.3 : b.id === chosen ? 0.8 : b.el === over ? 0.3 : 0, 16);
      b.press = slide(b.press, press?.b === b && !held ? 1 : 0, 26);
      b.dim = slide(b.dim, bright && !bright.has(b.id) && b.id !== chosen ? 1 : 0, 12);
      b.squash = slide(b.squash, 0, 13);
    }
    const { up } = plate;
    plate.up = slide(up, tidy && !project && started ? 0 : 1, tidy ? 9 : 3.4);
    if (lifted && up !== plate.up) {
      M!.Body.setPosition(lifted, { x: lifted.position.x, y: floor + plate.h * (0.5 - plate.up) });
      wakeAll();
    }
    shelf = slide(shelf, tidy && !project && !wide ? 1 : 0, 9);
    if (plate.y !== plate.to) {
      plate.y = Math.abs(plate.to - plate.y) < 0.5 ? plate.to : slide(plate.y, plate.to, 8);
      showPlate();
      busy = true;
    }
    const { x, y } = lamp;
    lamp.x = Math.abs(lamp.tx - lamp.x) < 0.5 ? lamp.tx : slide(lamp.x, lamp.tx, 7);
    lamp.y = Math.abs(lamp.ty - lamp.y) < 0.5 ? lamp.ty : slide(lamp.y, lamp.ty, 7);

    if (x !== lamp.x || y !== lamp.y) {
      busy = true;
      light();
    }

    if (busy || dirty) draw();
    if (!busy || ++drawn % 6 === 0) follow();
    if (busy) wake();
    else last = 0;
  };
  function wake() {
    if (!frame && !gone && seen) frame = requestAnimationFrame(tick);
  }

  /* ---------- hands ---------- */

  const at = (e: { clientX: number; clientY: number }) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const inRoom = (p: Point) => ({ x: between(p.x, 24, W - 24), y: between(p.y, 20, floor - 12) });
  let quiet = false;

  const grab = () => {
    if (!M || !engine || !press) return;
    const { b, id, x, y } = press;
    window.clearTimeout(press.timer);
    press = null;
    quiet = true;
    if (tidy) loosen();
    else if (b.set || b.glide) {
      if (project && toolset().includes(b.id)) topple(0, 0);
      if (b.body?.isStatic) letGo(b);
    }
    b.glide = null;
    if (!b.body) letGo(b);
    // Matter turns this point along with the body from here on.
    const pointB = { x: x - b.x, y: y - b.y };
    const pull = M.Constraint.create({ pointA: inRoom({ x, y }), bodyB: b.body!, pointB, length: 0.01, stiffness: 0.16, damping: 0.14 });
    M.Composite.add(engine.world, pull);
    b.body!.collisionFilter.mask = ~FENCE;
    held = { b, pull, id };
    stage.toggleAttribute("data-holding", true);
    wakeAll();
    wake();
  };
  function drop() {
    window.clearTimeout(press?.timer);
    press = null;
    if (held && M && engine) {
      M.Composite.remove(engine.world, held.pull);
      held.b.thrown = performance.now();
      held = null;
      stage.toggleAttribute("data-holding", false);
      wakeAll();
    }
    wake();
  }

  const onDown = (e: PointerEvent) => {
    const p = at(e);
    lamp.tx = p.x;
    lamp.ty = p.y;
    wake();
    const button = (e.target as Element).closest<HTMLElement>("[data-tool]");
    const b = button && blocks.find((x) => x.el === button);
    if (!b || e.button !== 0 || press || held) return;
    quiet = false;
    press = { b, id: e.pointerId, ...p, timer: 0 };
    if (still || !M) return;
    if (e.pointerType === "mouse") button.setPointerCapture(e.pointerId);
    else press.timer = window.setTimeout(grab, HOLD);
  };
  const onMove = (e: PointerEvent) => {
    const p = at(e);
    if (e.pointerType === "mouse") over = (e.target as Element).closest<HTMLElement>("[data-tool]");
    if (e.pointerType === "mouse" || held) {
      lamp.tx = p.x;
      lamp.ty = p.y;
      wake();
    }
    if (held && e.pointerId === held.id) held.pull.pointA = inRoom(p);
    else if (press && e.pointerId === press.id && !still && Math.hypot(p.x - press.x, p.y - press.y) > SLOP) {
      // Up or down with a finger is the page's.
      if (e.pointerType !== "mouse" && Math.abs(p.y - press.y) >= Math.abs(p.x - press.x)) return drop();
      grab();
      if (held) held.pull.pointA = inRoom(p);
    }
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId === (held?.id ?? press?.id)) drop();
  };
  const onLeave = () => {
    over = null;
    wake();
  };
  // A finger that has hold of a block moves the block and not the page.
  const onTouch = (e: TouchEvent) => {
    if (held && e.cancelable) e.preventDefault();
  };
  const onMenu = (e: Event) => {
    if (held || press) e.preventDefault();
  };
  const onFocus = (e: FocusEvent) => {
    // The blocks fall out from under the browser's own scrolling, so the whole stage comes into view first.
    if (!started && (e.target as Element).matches(":focus-visible")) stage.scrollIntoView({ block: "nearest", behavior: "instant" });
    start();
  };

  /** Aion comes through. */
  const onFlight = (e: Event) => {
    if (!M || !engine || !seen || !started) return;
    const f = (e as CustomEvent<Flight>).detail;
    const p = at({ clientX: f.x, clientY: f.y });
    if (p.y < -f.r || p.y > H + f.r) return;
    const vx = f.vx / 60, vy = f.vy / 60;
    if (Math.hypot(vx, vy) < 3) return;
    const touches = (b: Block) => {
      // Aion's middle, seen from the block as if that lay straight.
      const cos = Math.cos(b.a), sin = Math.sin(b.a);
      const dx = (p.x - b.x) * cos + (p.y - b.y) * sin, dy = (p.y - b.y) * cos - (p.x - b.x) * sin;
      return Math.hypot(dx - between(dx, -b.w / 2, b.w / 2), dy - between(dy, -b.h / 2, b.h / 2)) < f.r;
    };
    if (blocks.some((b) => b.set && touches(b))) {
      if (tidy) loosen();
      else topple(vx * 0.35, vy * 0.2);
    }
    const now = performance.now();
    let any = false;
    for (const b of blocks) {
      if (!b.body || b.body.isStatic || now - b.bumped < 220 || !touches(b)) continue;
      b.bumped = now;
      const far = Math.hypot(b.x - p.x, b.y - p.y) || 1;
      if (!any) wakeAll();
      any = true;
      M.Body.setVelocity(b.body, { x: b.body.velocity.x + vx * 0.3 + ((b.x - p.x) / far) * 7, y: b.body.velocity.y + Math.min(0, vy * 0.3) + ((b.y - p.y) / far) * 7 - 3 });
      M.Body.setAngularVelocity(b.body, b.body.angularVelocity + (Math.random() - 0.5) * 0.2);
    }
    if (any) wake();
  };

  /** A good throw knocks the tower down. */
  const onHit = ({ pairs }: Matter.IEventCollision<Matter.Engine>) => {
    if (!project || tidy) return;
    const now = performance.now();
    for (const { bodyA, bodyB } of pairs) {
      const hit = bodyA.label === "tower" ? bodyB : bodyB.label === "tower" ? bodyA : null;
      const b = hit && blocks.find((x) => x.body === hit);
      if (b && now - b.thrown < 1500 && hit.speed > 9) fall = { x: hit.velocity.x * 0.45, y: hit.velocity.y * 0.3 };
    }
  };
  if (M && engine) M.Events.on(engine, "collisionStart", onHit);

  /* ---------- coming and going ---------- */

  const refit = () => {
    if (stage.clientWidth === W && stage.clientHeight === H) return;
    const was = { W, floor };
    drop();
    measure();
    for (const b of blocks) {
      const { kind, brick } = shape(b.id, b.group);
      Object.assign(b, { kind, brick, w: brick.w * grid, h: brick.h * grid });
    }
    fitButtons();
    plate.y = plate.to = plateAt(project);
    showPlate();
    buildWalls();
    paintAll();
    later = [];
    queue = [];
    if (started) {
      const jump = (spots: Map<Block, Point & { a: number }>) => {
        for (const [b, to] of spots) {
          takeOut(b);
          b.glide = null;
          Object.assign(b, to);
          fix(b);
        }
      };
      const list = toolset();
      if (project) {
        jump(towerFor(project).spots);
        o.onBuilt(project);
      }
      const rest = blocks.filter((b) => !list.includes(b.id));
      if (tidy) jump(project ? restFor(rest) : pilesFor());
      else
        for (const b of rest) {
          b.x = between((b.x / was.W) * W, b.w / 2, W - b.w / 2);
          b.y = between(b.y - was.floor + floor, b.h, floor - b.h / 2);
          letGo(b);
        }
    }
    dirty = true;
    showTitles();
    wake();
  };

  measure();
  make();
  plate.y = plate.to = plateAt(null);
  showPlate();
  buildWalls();
  paintRoom();
  light();
  follow();
  // The rest is prepared a little at a time, so the page keeps scrolling smoothly.
  const chores = [
    ...blocks.map((b) => () => paint(b)),
    ...SELECTED_PROJECTS.map((p) => () => void towerOf(p.slug)),
    () => void pilesFor(),
  ];
  let chore = 0;
  const prepare = () => {
    const until = performance.now() + 7;
    while (chores.length && performance.now() < until) chores.shift()!();
    if (chores.length) chore = window.setTimeout(prepare, 4);
    else {
      ready = true;
      if (eager) start();
    }
  };
  chore = window.setTimeout(prepare);

  const resized = new ResizeObserver(refit);
  resized.observe(stage);
  const watch = new IntersectionObserver(
    ([entry]) => {
      seen = entry.isIntersecting;
      if (!seen) {
        drop();
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
        return;
      }
      if (entry.intersectionRatio > 0.28 || entry.intersectionRect.height > window.innerHeight * 0.45) start();
      wake();
    },
    { threshold: [0, 0.3, 0.5] }
  );
  watch.observe(stage);
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("touchmove", onTouch, { passive: false });
  stage.addEventListener("contextmenu", onMenu);
  stage.addEventListener("focusin", onFocus);
  window.addEventListener(FLIGHT_EVENT, onFlight);

  return {
    build,
    setTidy,
    /** The block that is being talked about stands out from the others. */
    choose: (id: string) => {
      chosen = id;
      wake();
    },
    hint: (ids: string[] | null) => {
      hinted = ids && new Set(ids);
      wake();
    },
    setDark: (dark: boolean) => {
      if (o.dark === dark) return;
      o.dark = dark;
      paintAll();
      draw();
    },
    /** The end of a drag is not a press. */
    wasDragged: () => quiet,
    destroy: () => {
      gone = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(press?.timer);
      window.clearTimeout(chore);
      resized.disconnect();
      watch.disconnect();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("touchmove", onTouch);
      stage.removeEventListener("contextmenu", onMenu);
      stage.removeEventListener("focusin", onFocus);
      window.removeEventListener(FLIGHT_EVENT, onFlight);
      if (M && engine) {
        M.Events.off(engine, "collisionStart", onHit);
        M.Composite.clear(engine.world, false);
        M.Engine.clear(engine);
      }
    },
  };
}
export type Toybox = ReturnType<typeof createToybox>;
