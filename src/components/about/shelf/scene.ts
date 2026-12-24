import {
  BackSide, BoxGeometry, Color, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping,
  Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SpotLight, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
  type BufferGeometry, type Material, type Texture,
} from "three";
import type { Flight } from "../../../lib/aion/flight";
import { FAR, makeWallMaterial, NEAR, softenShadows } from "./soft";
import { VIEWS, type ThingId } from "./spots";
import { makeShelf, makeThings, type Thing } from "./things";
import { blot } from "./textures";

/** The camera stands this far from the wall and this far above the shelf, and looks straight at the wall. */
const AWAY = 20;
const EYE = 3.6;
const GRAVITY = 15;
const LANE = 6.15;
const CONFETTI = 120;

export interface ShelfParts {
  /** The section. The light's place is written on it for the plaster behind. */
  root: HTMLElement;
  /** Gets the canvas as its only child. */
  holder: HTMLElement;
  /** Holds the still picture and the buttons. Its place on the page decides the place and size of the live scene. */
  stage: HTMLElement;
  buttons: Partial<Record<ThingId, HTMLElement>>;
  perch: HTMLElement;
  photo: string;
  view: "wide" | "tall";
  dark: boolean;
  /** Reduced motion: things take their new place at once. */
  calm: boolean;
  onLight: () => void;
  onLost: () => void;
  onBack: () => void;
  /** Aion's seat has moved. */
  onSeat: () => void;
}

interface Body extends Thing {
  id: ThingId;
  y: number; vy: number;
  /** Sideways and forward rocking. */
  a: number; va: number; b: number; vb: number;
  dx: number; vx: number;
  spin: number; vspin: number;
  dz: number;
  over: number; overUntil: number;
  hitAt: number;
  blot: Mesh;
}

/** A small studio for the reflections: a window, a warm lamp and a dim room. */
function studio() {
  const room = new Scene();
  const panel = (colour: string, much: number, w: number, h: number, at: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(much), side: DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(new Mesh(new BoxGeometry(20, 14, 20), new MeshBasicMaterial({ color: new Color("#8d7f75").multiplyScalar(0.5), side: BackSide })));
  panel("#fff6e8", 10, 6, 5, [-6.5, 5, 6]);
  panel("#fff1dc", 9, 1.4, 8, [8, 2.5, 5]);
  panel("#fff8ee", 7, 0.7, 6, [-1.5, 1, 9.5]);
  panel("#e6eef4", 3, 10, 4, [1, 6.6, 1]);
  panel("#7a4a30", 0.9, 12, 5, [0, -6, 4]);
  return room;
}
const spring = (at: number, speed: number, to: number, k: number, c: number, dt: number) => speed + ((to - at) * k - speed * c) * dt;
const soft = (t: number) => t * t * (3 - 2 * t);

const breathe = () => new Promise((go) => setTimeout(go));

export async function openShelf(parts: ShelfParts) {
  const { root, holder, buttons, perch, calm } = parts;
  const view = VIEWS[parts.view];
  const tall = parts.view === "tall";
  let dark = parts.dark;

  const [photo] = await Promise.all([new TextureLoader().loadAsync(parts.photo), document.fonts?.load("40px Rakkas", "Hi, I'm Varsha.").catch(() => [])]);
  photo.colorSpace = SRGBColorSpace;
  photo.anisotropy = 8;

  softenShadows();
  const canvas = document.createElement("canvas");
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  // Checking the shaders makes the page wait for the graphics card.
  renderer.debug.checkShaderErrors = import.meta.env?.DEV ?? false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 4, 40);
  let mirror: Texture | null = null;
  const reflect = () => {
    const maker = new PMREMGenerator(renderer);
    const room = studio();
    mirror?.dispose();
    mirror = maker.fromScene(room, 0.03).texture;
    scene.environment = mirror;
    room.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as Material).dispose();
      }
    });
    maker.dispose();
  };
  reflect();

  const wallMaterial = makeWallMaterial();
  const wall = new Mesh(new PlaneGeometry(40, 14), wallMaterial);
  wall.position.y = 1.5;
  await breathe();
  scene.add(wall, makeShelf());

  const things = await makeThings(photo, breathe);
  const under = new MeshBasicMaterial({ map: blot(), transparent: true, depthWrite: false, toneMapped: false });
  const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const bodies: Body[] = things.all.map((t) => {
    const spot = new Mesh(flat, under);
    spot.scale.set(t.foot[0] * 2.7, 1, t.foot[1] * 2.7 + 0.12);
    scene.add(t.group, spot);
    t.group.rotation.order = "YXZ";
    return { ...t, id: t.id as ThingId, y: 0, vy: 0, a: 0, va: 0, b: 0, vb: 0, dx: 0, vx: 0, spin: 0, vspin: 0, dz: 0, over: 0, overUntil: 0, hitAt: 0, blot: spot };
  });
  const body = Object.fromEntries(bodies.map((b) => [b.id, b])) as Record<ThingId, Body>;
  // Where the shelf meets the wall it is always a little darker.
  const seam = new Mesh(flat, under);
  seam.scale.set(60, 1, 0.5);
  seam.position.set(0, 0.002, 0);
  scene.add(seam);

  /* ---------- the two lights ---------- */
  const key = new SpotLight("#fff2de", 0, 0, 1, 1, 2);
  const lampLight = new SpotLight("#ffb163", 0, 0, 1.12, 0.6, 1.7);
  for (const [light, size] of [[key, 2048], [lampLight, 1024]] as const) {
    light.castShadow = true;
    light.shadow.mapSize.set(size, size);
    light.shadow.camera.near = NEAR;
    light.shadow.camera.far = FAR;
    light.shadow.bias = -0.00012;
    light.shadow.normalBias = 0.012;
    scene.add(light, light.target);
  }
  const resting = () => (dark ? view.night : view.day);
  const at = { x: resting()[0], y: resting()[1] };
  const to = { ...at };
  let led = false;

  const shine = () => {
    const u = wallMaterial.uniforms;
    if (dark) {
      key.position.set(at.x * 0.75 + camera.position.x * 0.25, at.y * 0.6 + 2.6, 10);
      key.target.position.set(at.x, at.y, 0.8);
      key.angle = 0.33;
      key.intensity = 160;
      key.color.set("#ffcf9a");
      u.reach.value = 3;
    } else {
      key.position.set(at.x, at.y + 1.3, 9);
      key.target.position.set(camera.position.x, 1, 0.8);
      key.angle = tall ? 0.95 : 1.02;
      key.intensity = 330;
      key.color.set("#fff0da");
      u.reach.value = 9;
    }
    key.shadow.radius = (dark ? 1.1 : 2.3) / (4 * Math.tan(key.angle));
    u.much.value = dark ? 0.62 : 0.54;
    u.aim.value.set(at.x, at.y, 0);

    const hood = things.hood;
    hood.updateWorldMatrix(true, false);
    const from = new Vector3(0, -0.46, 0).applyMatrix4(hood.matrixWorld);
    const way = new Vector3(0, -1, 0).transformDirection(hood.matrixWorld);
    lampLight.position.copy(from);
    lampLight.target.position.copy(from).add(way);
    lampLight.intensity = dark ? 20 : 0;
    lampLight.shadow.intensity = dark ? 1 : 0;
    lampLight.shadow.autoUpdate = dark;
    lampLight.shadow.radius = 0.5 / (4 * Math.tan(lampLight.angle));
    u.lampAt.value.copy(from);
    u.lampWay.value.copy(way);
    u.lampGlow.value = dark ? 7 : 0;
    things.bulb.emissiveIntensity = dark ? 5 : 0;
    things.lining.emissiveIntensity = dark ? 1.5 : 0;
    scene.environmentIntensity = dark ? 0.17 : 0.62;
    // The photo keeps its own colours. Only at night the room takes a little off them.
    const lit = dark ? 0.5 + 0.46 * Math.exp(-(((at.x - body.photo.x) / 2.6) ** 2 + ((at.y - 1.5) / 2.6) ** 2)) : 1;
    (things.window.material as MeshBasicMaterial).color.setRGB(lit, lit * (dark ? 0.94 : 1), lit * (dark ? 0.87 : 1));
    const glass = things.glass.material as MeshBasicMaterial;
    glass.map!.offset.x = (at.x - body.photo.x) * -0.035 + 0.1;
    glass.opacity = dark ? 0.045 : 0.09;
  };

  /* ---------- where everything is on the page ---------- */
  let W = 1, H = 1, unit = 100, ox = 0, oy = 0, left = 0, top = 0, pan = 0, panMax = 0, sharp = Math.min(2, window.devicePixelRatio || 1);
  /** From the page to the wall, and from a point in the room to the page. */
  const wallAt = (x: number, y: number) => ({ x: (x - ox) / unit + pan, y: (oy - y) / unit });
  const pageAt = (x: number, y: number, z: number) => {
    const near = AWAY / (AWAY - z);
    return { x: ox + (camera.position.x + (x - camera.position.x) * near - pan) * unit, y: oy - (EYE + (y - EYE) * near) * unit };
  };
  const frameUp = () => {
    camera.position.set(view.cam + pan, EYE, AWAY);
    const n = camera.near / AWAY;
    const a = wallAt(0, 0), b = wallAt(W, H);
    camera.projectionMatrix.makePerspective((a.x - camera.position.x) * n, (b.x - camera.position.x) * n, (a.y - EYE) * n, (b.y - EYE) * n, camera.near, camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  const measure = () => {
    const s = holder.getBoundingClientRect();
    const r = parts.stage.getBoundingClientRect();
    W = Math.max(1, s.width);
    H = Math.max(1, s.height);
    unit = r.width / view.w || 100;
    left = r.left - s.left;
    top = r.top - s.top;
    ox = left - view.left * unit;
    oy = top + view.top * unit;
    panMax = tall ? Math.max(0, 6.75 - (W / unit + view.left)) : 0;
    pan = Math.min(pan, panMax);
    renderer.setPixelRatio(sharp);
    renderer.setSize(W, H);
    frameUp();
  };
  let seatX = NaN, seatY = NaN;
  const label = () => {
    for (const b of bodies) {
      const el = buttons[b.id];
      if (!el) continue;
      const z = b.z + b.dz + b.foot[1] * 0.5;
      const lift = b.id === "rover" ? 0 : b.y;
      const p = pageAt(b.x + b.dx + b.reach[0], lift + b.reach[2], z);
      const q = pageAt(b.x + b.dx + b.reach[1], lift, z);
      el.style.cssText = `left:${(p.x - left).toFixed(1)}px;top:${(p.y - top).toFixed(1)}px;width:${(q.x - p.x).toFixed(1)}px;height:${(q.y - p.y).toFixed(1)}px`;
    }
    root.style.setProperty("--x", `${(ox + (at.x - pan) * unit).toFixed(1)}px`);
    root.style.setProperty("--y", `${(oy - at.y * unit).toFixed(1)}px`);
    const s = tall ? pageAt(body.books.x - 0.05, body.books.reach[2], body.books.z + 0.1) : pageAt(0.98, 0, 1);
    if (Math.abs(s.x - seatX) + Math.abs(s.y - seatY) > 0.5 || Number.isNaN(seatX)) {
      const first = Number.isNaN(seatX);
      seatX = s.x;
      seatY = s.y;
      perch.style.cssText = `left:${(s.x - left).toFixed(1)}px;top:${(s.y - top).toFixed(1)}px`;
      if (!first) parts.onSeat();
    }
  };

  /* ---------- paper confetti ---------- */
  const paper = new InstancedMesh(new PlaneGeometry(0.092, 0.06), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8 }), CONFETTI);
  paper.castShadow = true;
  paper.frustumCulled = false;
  const hues = ["#94203f", "#e2a32f", "#a9cde2", "#f7efe0", "#d9607d"].map((c) => new Color(c));
  const bits = Array.from({ length: CONFETTI }, (_, i) => {
    paper.setColorAt(i, hues[i % hues.length]);
    return { x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, sx: 0, sy: 0, moving: false, phase: i };
  });
  const dummy = new Object3D();
  const nowhere = new Matrix4().makeScale(0, 0, 0);
  bits.forEach((_, i) => paper.setMatrixAt(i, nowhere));
  scene.add(paper);
  let nextBit = 0;
  const burst = (x: number, y: number, z: number) => {
    for (let i = 0; i < 60; i++) {
      const b = bits[nextBit++ % CONFETTI];
      const way = Math.random() * Math.PI * 2, out = Math.random() ** 0.6 * 3;
      Object.assign(b, { x, y, z, vx: Math.cos(way) * out, vz: Math.sin(way) * out * 0.42 + 0.25, vy: 3.2 + Math.random() * 3.4, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, sx: 5 + Math.random() * 9, sy: 4 + Math.random() * 8, moving: true });
    }
  };
  const flutter = (dt: number, now: number) => {
    let any = false;
    bits.forEach((b, i) => {
      if (!b.moving) return;
      any = true;
      b.vy -= 7.5 * dt;
      const drag = Math.exp(-(b.vy < 0 ? 3.4 : 1.5) * dt);
      b.vx = b.vx * drag + Math.sin(now * 0.006 + b.phase) * 0.9 * dt;
      b.vy *= drag;
      b.vz *= drag;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = Math.max(0.05, b.z + b.vz * dt);
      b.rx += b.sx * dt;
      b.ry += b.sy * dt;
      const onShelf = b.z < 2.12;
      if (onShelf && b.y < 0.012 && b.y > -0.25) {
        b.y = 0.008 + (i % 9) * 0.0016;
        b.rx = -Math.PI / 2;
        b.ry = 0;
        b.moving = false;
      } else if (b.y < -3) b.moving = false;
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.rx, b.ry, b.rz);
      dummy.updateMatrix();
      paper.setMatrixAt(i, b.y < -3 ? nowhere : dummy.matrix);
    });
    if (any) paper.instanceMatrix.needsUpdate = true;
    return any;
  };

  /* ---------- how each thing answers ---------- */
  /** Each book can be pulled out to one side. The top one jumps and turns round instead. */
  const slides = things.volumes.map((v) => ({ at: 0, v: 0, to: 0, until: 0, x: v.position.x, yaw: v.rotation.y, y: v.position.y }));
  const jump = { y: 0, v: 0, spin: 0 };
  let nextBook = 3;
  const sway = things.stems.map(() => ({ a: 0, v: 0 }));
  const grow: { leaf: Mesh; at: number; v: number }[] = [];
  let grown = 0;
  const nod = { a: 0, v: 0 };
  const tap = { a: 0, v: 0 };
  /** 0 is standing on the shelf and 1 is with the back to the room. */
  const turn = { start: 0, on: false, back: false };
  const rover = { to: body.rover.x, v: 0, heading: -1, yaw: Math.PI, passing: new Set<ThingId>(), driven: false };
  const HOOD = { x: -0.06, z: -0.42 };

  const kick = (b: Body, side: number, much: number) => {
    if (calm) return;
    b.va -= side * much;
    b.vb += (Math.random() - 0.5) * much * 0.5;
    if (b.id === "plant") sway.forEach((s, i) => (s.v -= side * much * (1.1 + i * 0.12)));
    if (b.id === "lamp") nod.v += side * much * 1.3;
    if (b.id === "mic") tap.v += side * much * 1.2;
  };
  const topple = (b: Body, side: number, now: number) => {
    b.over = -side * b.fall;
    b.overUntil = now + 1150;
    kick(b, side, 1.5);
  };

  const poke = (id: ThingId, now = performance.now()) => {
    const b = body[id];
    if (id === "photo") {
      if (calm) turn.back = !turn.back;
      else if (!turn.on) Object.assign(turn, { on: true, start: now });
    } else if (id === "books") {
      const s = slides[nextBook];
      nextBook = (nextBook + 3) % 4;
      if (s === slides[3] && !calm) {
        if (!jump.y) jump.v = 4.4;
      } else {
        s.to = nextBook % 2 ? -0.42 : 0.42;
        s.until = now + 1000;
        if (calm) for (const o of slides) if (o !== s) o.to = 0;
      }
      kick(b, 1, 0.25);
    } else if (id === "trophy" && !calm) {
      if (b.y > 0.02) return wake();
      b.vy = 4.3;
      b.vspin = (Math.PI * 2) / ((2 * 4.3) / GRAVITY);
      burst(b.x, 1.4, b.z);
    } else if (id === "mic") {
      kick(b, Math.random() > 0.5 ? 1 : -1, 1.5);
      if (!calm) tap.v += 5;
    } else if (id === "plant") {
      const leaf = things.buds[grown];
      if (leaf) {
        grown++;
        leaf.visible = true;
        if (calm) leaf.scale.setScalar(leaf.userData.size);
        else grow.push({ leaf, at: 0, v: 0 });
      }
      kick(b, grown % 2 ? 1 : -1, 0.7);
    } else if (id === "rover" && !calm) {
      const [low, high] = lane();
      let dest = rover.to + rover.heading * 3.4;
      if (dest < low || dest > high) dest = Math.abs((rover.heading < 0 ? low : high) - b.x) > 1.4 ? (rover.heading < 0 ? low : high) : rover.to - rover.heading * 3.4;
      rover.to = Math.max(low, Math.min(high, dest));
    } else if (id === "lamp") {
      if (!calm) nod.v += 3.4;
      parts.onLight();
    }
    wake();
  };
  const lane = (): [number, number] => {
    if (!tall) return [-LANE, LANE];
    const from = wallAt(0, 0).x, until = wallAt(W, 0).x;
    return [Math.max(-LANE, from + 0.75), Math.min(LANE, until - 0.75)];
  };

  let held: { b: Body; x: number; y: number; dx: number } | null = null;
  const pick = (id: ThingId, x: number, y: number) => {
    if (calm) return;
    held = { b: body[id], x, y, dx: body[id].dx };
    wake();
  };
  let pull = { x: 0, y: 0 };
  const carry = (x: number, y: number) => {
    if (!held) return;
    if (held.b.id === "rover") {
      const [low, high] = lane();
      rover.to = Math.max(low, Math.min(high, wallAt(x, y).x));
      rover.driven = true;
    } else pull = { x: (x - held.x) / unit, y: Math.max(0, (held.y - y) / unit) };
    wake();
  };
  const drop = () => {
    held = null;
    pull = { x: 0, y: 0 };
    rover.driven = false;
    wake();
  };

  /* ---------- one step ---------- */
  const move = (dt: number, now: number) => {
    let busy = false;
    const still = (...v: number[]) => v.every((n) => Math.abs(n) < 0.0012);
    for (const b of bodies) {
      if (b.id === "rover") continue;
      const mine = held?.b === b;
      if (mine) {
        const x = Math.max(-2.6, Math.min(2.6, pull.x)), y = Math.min(3, pull.y + 0.08);
        b.vx = spring(b.dx, b.vx, x, 190, 22, dt);
        b.vy = spring(b.y, b.vy, y, 190, 22, dt);
        b.va = spring(b.a, b.va, Math.max(-0.5, Math.min(0.5, -b.vx * 0.07)), 90, 9, dt);
        b.dz += (0.5 - b.dz) * Math.min(1, dt * 8);
        busy = true;
      } else {
        const up = b.y > 0 || b.vy > 0;
        if (up) b.vy -= GRAVITY * dt;
        b.vx = spring(b.dx, b.vx, 0, up ? 46 : 70, up ? 9 : 15, dt);
        b.dz += (0 - b.dz) * Math.min(1, dt * 7);
        if (Math.abs(b.dz) < 0.002) b.dz = 0;
        if (b.over && now > b.overUntil) {
          b.over = 0;
          b.vy = Math.max(b.vy, 2.2);
        }
        const loose = b.over ? 40 : 120;
        b.va = spring(b.a, b.va, b.over, loose, b.over ? 9 : 8.5, dt);
      }
      b.vb = spring(b.b, b.vb, 0, 130, 9, dt);
      b.dx += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.va * dt;
      b.b += b.vb * dt;
      if (b.vspin) {
        b.spin += b.vspin * dt;
        if (b.spin >= Math.PI * 2) b.spin = b.vspin = 0;
      }
      if (b.y < 0) {
        const hit = -b.vy;
        b.y = 0;
        b.vy = hit > 1.1 ? hit * 0.26 : 0;
        if (hit > 1.4) {
          // It lands on one edge first, and its neighbours feel it.
          b.va += (Math.random() > 0.5 ? 1 : -1) * Math.min(1.1, hit * 0.16);
          for (const n of bodies) if (n !== b && n.id !== "rover" && Math.abs(n.x - b.x) < 2.4) n.vb += hit * 0.05;
          if (body.plant !== b) sway.forEach((s) => (s.v += (Math.random() - 0.5) * hit * 0.12));
        }
      }
      if (still(b.a - b.over, b.va * 0.3, b.b, b.vb * 0.3, b.dx, b.vx * 0.3, b.y, b.vy, b.dz) && !b.vspin) {
        if (!b.over) Object.assign(b, { a: 0, va: 0, b: 0, vb: 0, dx: 0, vx: 0 });
        else busy = true;
      } else busy = true;
    }

    slides.forEach((s, i) => {
      if (s.to && !calm && now > s.until) s.to = 0;
      s.v = spring(s.at, s.v, s.to, 95, 13, dt);
      s.at = calm ? s.to : s.at + s.v * dt;
      const v = things.volumes[i];
      v.position.x = s.x + s.at;
      v.rotation.y = s.yaw - s.at * 0.35 + (i === 3 ? jump.spin : 0);
      if (i === 3) v.position.y = s.y + jump.y;
      if (!still(s.at - s.to, s.v * 0.3) || (s.to && !calm)) busy = true;
    });
    if (jump.v || jump.y) {
      jump.v -= GRAVITY * dt;
      jump.y += jump.v * dt;
      jump.spin += dt * ((Math.PI * 2 * GRAVITY) / 8.8);
      if (jump.y <= 0) {
        Object.assign(jump, { y: 0, v: 0, spin: 0 });
        body.books.va += 0.45;
        body.books.vb += 0.5;
      }
      busy = true;
    }
    sway.forEach((s, i) => {
      s.v = spring(s.a, s.v, 0, 62 - i * 5, 3.2, dt);
      s.a += s.v * dt;
      things.stems[i].stem.rotation.z = s.a * 0.5;
      things.stems[i].leaves.forEach((l, k) => {
        l.userData.z ??= l.rotation.z;
        l.rotation.z = l.userData.z + s.a * (0.5 + (k % 3) * 0.3);
      });
      if (!still(s.a, s.v * 0.2)) busy = true;
      else s.a = s.v = 0;
    });
    for (const g of [...grow]) {
      g.v = spring(g.at, g.v, 1, 130, 9, dt);
      g.at += g.v * dt;
      g.leaf.scale.setScalar(Math.max(0.0001, g.at * g.leaf.userData.size));
      if (still(g.at - 1, g.v * 0.3)) grow.splice(grow.indexOf(g), 1);
      busy = true;
    }
    for (const [s, k, c] of [[nod, 70, 5], [tap, 95, 4.6]] as const) {
      s.v = spring(s.a, s.v, 0, k, c, dt);
      s.a += s.v * dt;
      if (!still(s.a, s.v * 0.3)) busy = true;
      else s.a = s.v = 0;
    }

    // The rover turns on the spot first and then drives.
    const r = body.rover;
    const gap = rover.to - r.x;
    if (Math.abs(gap) > 0.02 && Math.sign(gap) !== rover.heading && (Math.abs(gap) > 0.12 || !rover.driven)) rover.heading = Math.sign(gap);
    const face = rover.heading > 0 ? 0 : Math.PI;
    const off = face - rover.yaw;
    rover.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * 5.2);
    const ready = Math.abs(off) < 0.5;
    const fastest = Math.min(rover.driven ? 4.6 : 2.3, Math.sqrt(2 * 5 * Math.abs(gap)));
    const wish = ready && Math.sign(gap) === rover.heading ? Math.sign(gap) * fastest : 0;
    const was = rover.v;
    rover.v += Math.max(-9 * dt, Math.min(9 * dt, wish - rover.v));
    if (Math.abs(gap) < 0.02 && Math.abs(rover.v) < 0.25) rover.v = 0;
    r.x += rover.v * dt;
    r.vb = spring(r.b, r.vb, 0, 120, 9, dt);
    r.b += r.vb * dt;
    r.va = spring(r.a, r.va, r.over, r.over ? 50 : 150, 9, dt) + ((rover.v - was) / dt) * 0.0022 * rover.heading * 60 * dt;
    if (r.over && now > r.overUntil) r.over = 0;
    r.a += r.va * dt;
    if (Math.abs(rover.v) > 0.3) r.va += Math.sin(r.x * 21) * 0.05;
    things.wheels.forEach((w, i) => (w.rotation.z -= (rover.v * rover.heading * dt + (i % 2 ? 1 : -1) * Math.sign(off) * Math.min(Math.abs(off), dt * 5.2) * 0.33) / things.wheel));
    if (rover.v || Math.abs(off) > 0.001 || !still(r.a - r.over, r.va * 0.2, r.b, r.vb * 0.2) || r.over || held?.b === r) busy = true;
    if (rover.v)
      for (const b of bodies) {
        if (b === r) continue;
        const near = Math.abs(b.x - r.x) < b.foot[0] + 0.55;
        if (near && !rover.passing.has(b.id)) {
          rover.passing.add(b.id);
          kick(b, Math.sign(rover.v), 0.35 + Math.abs(rover.v) * 0.14);
        } else if (!near) rover.passing.delete(b.id);
      }
    if (flutter(dt, now)) busy = true;
    return busy;
  };

  /** Puts every group where its numbers say, rocking on the edge of its foot. */
  const pose = (now: number) => {
    for (const b of bodies) {
      const side = b.a > 0 ? -1 : 1;
      const front = b.b > 0 ? 1 : -1;
      const g = b.group;
      let x = b.x + b.dx + side * b.foot[0] * (1 - Math.cos(b.a));
      let y = b.y + Math.abs(Math.sin(b.a)) * b.foot[0] + Math.abs(Math.sin(b.b)) * b.foot[1];
      let z = b.z + b.dz + front * b.foot[1] * (1 - Math.cos(b.b));
      let yaw = b.yaw + b.spin, lean = b.b;
      if (b.id === "photo") {
        const t = turn.on ? (now - turn.start) / 1000 : 0;
        let out = 0, round = 0;
        if (turn.on) {
          out = soft(Math.min(1, t / 0.34)) * (1 - soft(Math.max(0, Math.min(1, (t - 2.75) / 0.36))));
          round = (soft(Math.max(0, Math.min(1, (t - 0.18) / 0.55))) + soft(Math.max(0, Math.min(1, (t - 2.2) / 0.6)))) * Math.PI;
          if (t > 3.12) {
            turn.on = false;
            b.va = 0.5;
            b.vb = 0.8;
          }
        }
        if (turn.back) [out, round] = [1, Math.PI];
        // It turns a little towards the light. With reduced motion it stays as it is in the picture.
        const [lx, ly] = calm ? resting() : [at.x, at.y];
        const look = Math.max(-1, Math.min(1, (lx - b.x) / 9));
        // Held or turning it stands up straight, otherwise it leans on the wall.
        const up = Math.max(out, Math.min(1, b.y * 3));
        lean += -0.12 * (1 - up) - Math.max(-1, Math.min(1, (ly - 1.6) / 5)) * 0.025;
        yaw += round + (look - 0.35) * 0.12;
        z += out * 0.95;
        y += Math.sin(Math.min(1, out) * Math.PI * 0.5) * 0.2;
      } else if (b.id === "rover") {
        yaw = rover.yaw;
      }
      g.position.set(x, y, z);
      g.rotation.set(lean, yaw, b.id === "rover" ? b.a * rover.heading : b.a);
      b.blot.position.set(b.x + b.dx, 0.004, b.z + b.dz);
      b.blot.visible = b.y < 0.5;
    }
    things.head.rotation.set(0.42 + tap.a * 0.5, 0, 0.34 + tap.a * 0.35);
    things.hood.rotation.set(HOOD.x, 0, HOOD.z + nod.a * 0.6);
  };

  /* ---------- drawing, only when something has changed ---------- */
  let frame = 0, last = 0, seen = true, gone = false, lost = false, revived = false, opening = 0;
  const order = [...bodies].sort((p, q) => p.x - q.x);
  let hops: { b: Body; when: number }[] = [];
  const slow: number[] = [];
  let slide = 0;
  let sliding = false;

  const draw = (now: number) => {
    shine();
    pose(now);
    things.hood.updateWorldMatrix(true, false);
    frameUp();
    renderer.render(scene, camera);
    label();
  };
  const tick = (now: number) => {
    frame = 0;
    if (gone || lost || !seen) return;
    const real = last ? now - last : 16;
    const dt = Math.min(0.032, Math.max(0.001, real / 1000));
    // A slow graphics card gets fewer pixels instead of fewer frames.
    if (last && real < 200) {
      slow.push(real);
      if (slow.length > 24) slow.shift();
      if (slow.length === 24 && sharp > 1 && [...slow].sort((p, q) => p - q)[12] > 25) {
        slow.length = 0;
        sharp = Math.max(1, sharp - 0.5);
        renderer.setPixelRatio(sharp);
      }
    }
    last = now;
    const ease = calm ? 1 : 1 - Math.exp(-dt * 7);
    at.x += (to.x - at.x) * ease;
    at.y += (to.y - at.y) * ease;
    let busy = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.004;
    if (hops.length) {
      hops = hops.filter(({ b, when }) => {
        if (now - opening < when) return true;
        if (b.id === "rover") b.vb = 1.6;
        else b.vy = 3.1;
        return false;
      });
      busy = true;
    }
    if (!sliding && slide) {
      setPan(pan + slide * dt);
      slide *= Math.exp(-dt * 3.4);
      if (Math.abs(slide) < 0.05) slide = 0;
      else busy = true;
    }
    for (let i = 0; i < 2; i++) if (move(dt / 2, now)) busy = true;
    if (turn.on) busy = true;
    if (held) busy = true;
    draw(now);
    if (busy) wake();
    else last = 0;
  };
  const wake = () => {
    if (!frame && !gone && !lost && seen) frame = requestAnimationFrame(tick);
  };

  /* ---------- walking along the shelf on a phone ---------- */
  const setPan = (x: number) => {
    const next = Math.max(0, Math.min(panMax, x));
    if (next !== x) slide = 0;
    const by = next - pan;
    pan = next;
    at.x += by;
    to.x += by;
  };

  const seeing = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    last = 0;
    wake();
  });
  const sized = new ResizeObserver(() => {
    if (gone) return;
    measure();
    last = 0;
    // Setting the size clears the canvas, so it is filled again before anyone sees it empty.
    if (seen && !lost) draw(performance.now());
  });
  const onFly = (e: Event) => {
    if (calm || !seen) return;
    const f = (e as CustomEvent<Flight>).detail;
    const s = holder.getBoundingClientRect();
    const now = performance.now();
    for (const b of bodies) {
      const el = buttons[b.id];
      if (!el || now - b.hitAt < 420) continue;
      const l = s.left + left + el.offsetLeft, t = s.top + top + el.offsetTop;
      if (f.x + f.r * 0.7 < l || f.x - f.r * 0.7 > l + el.offsetWidth || f.y + f.r * 0.7 < t || f.y - f.r * 0.7 > t + el.offsetHeight) continue;
      const speed = Math.hypot(f.vx, f.vy);
      if (speed < 60) continue;
      b.hitAt = now;
      const side = Math.abs(f.vx) > 40 ? Math.sign(f.vx) : f.x < l + el.offsetWidth / 2 ? 1 : -1;
      if (speed > 620 && b.fall > 0.2 && b.y < 0.1) topple(b, side, now);
      else kick(b, side, Math.min(2.4, 0.5 + speed / 550));
      // The lamp is a light switch for Aion as well.
      if (b.id === "lamp" && speed > 420) {
        nod.v += 3;
        parts.onLight();
      }
      if (b.id === "books") slides.forEach((v, i) => (v.v += (Math.random() - 0.2) * Math.min(4, speed / 260) * (i / 3)));
      if (b.id === "rover") rover.to = Math.max(lane()[0], Math.min(lane()[1], b.x + side * Math.min(1.6, speed / 700)));
      wake();
    }
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
    frame = 0;
    parts.onLost();
  };
  const onRestored = () => {
    lost = false;
    revived = true;
    last = 0;
    reflect();
    measure();
    draw(performance.now());
    parts.onBack();
  };

  measure();
  pose(0);
  shine();
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    // Compiled on the first frame then.
  }
  holder.replaceChildren(canvas);
  draw(performance.now());

  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  window.addEventListener("aion:fly", onFly);
  seeing.observe(holder);
  sized.observe(holder);
  sized.observe(parts.stage);

  return {
    canvas,
    poke,
    pick,
    carry,
    drop,
    /** One after another the things jump and land, so everyone sees that they are loose. */
    greet() {
      if (calm) return;
      opening = performance.now();
      hops = order.map((b, i) => ({ b, when: 60 + i * 105 }));
      wake();
    },
    /** The pointer brushes past something. */
    brush(id: ThingId, dx: number) {
      if (held || Math.abs(dx) < 1) return;
      kick(body[id], Math.sign(dx), Math.min(0.5, Math.abs(dx) * 0.02));
      wake();
    },
    aim(x: number, y: number) {
      const w = wallAt(x, y);
      to.x = w.x;
      to.y = Math.max(-1.4, w.y);
      led = true;
      wake();
    },
    light(next: boolean) {
      if (next === dark) return;
      dark = next;
      if (!led) [at.x, at.y] = [to.x, to.y] = resting();
      if (!lost) draw(performance.now());
    },
    /** Moves the view along the shelf by a distance in pixels, and lets it run on from there at a speed. */
    walk(dx: number) {
      sliding = true;
      setPan(pan - dx / unit);
      wake();
    },
    letGo(speed: number) {
      sliding = false;
      slide = calm ? 0 : Math.max(-9, Math.min(9, -speed / unit));
      wake();
    },
    /** Brings a thing into view for someone using the keyboard. */
    show(id: ThingId) {
      if (!tall) return;
      setPan(body[id].x - view.left - W / unit / 2);
      wake();
    },
    close() {
      gone = true;
      cancelAnimationFrame(frame);
      seeing.disconnect();
      sized.disconnect();
      window.removeEventListener("aion:fly", onFly);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      canvas.remove();
      // After a crash of the graphics driver three still holds names from before it. Losing the context frees everything anyway.
      if (revived) return renderer.forceContextLoss();
      const seenMaps = new Set<Texture>();
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        (o.geometry as BufferGeometry).dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          for (const v of Object.values(m)) if (v && (v as Texture).isTexture) seenMaps.add(v as Texture);
          m.dispose();
        }
      });
      seenMaps.forEach((t) => t.dispose());
      key.dispose();
      lampLight.dispose();
      paper.dispose();
      mirror?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Shelf = Awaited<ReturnType<typeof openShelf>>;
