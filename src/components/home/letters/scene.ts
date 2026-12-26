import {
  Color, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, ShapePath, SpotLight, WebGLRenderer,
} from "three";
import type { Flight } from "../../../lib/aion/flight";
import { ASCENT, EM, GLYPHS } from "./glyphs";
import { makeShadow } from "./shadow";

/** Pixels to one unit of the scene. The wall is at z = 0, where the scene lies exactly on the page. */
const UNIT = 100;
/** The visitor stands this far from the wall. */
const AWAY = 15;
/** How far a letter stands out, in parts of its size. */
const THICK = 0.125;
const GRAVITY = 26;

interface Parts {
  /** Gets the canvas as its only child. */
  holder: HTMLElement;
  /** The headline on the page. The letters stand where it is written. */
  words: HTMLElement;
  /** What the letters fall on: its lower edge. */
  floor: HTMLElement;
  dark: boolean;
  /** Reduced motion: the letters are lit, and that is all. */
  calm: boolean;
  onLost: () => void;
  onBack: () => void;
}

/** wall: on its nail. held: in the visitor's hand. loose: in the air or on the floor. back: on its way home. */
type State = "wall" | "held" | "loose" | "back";
interface Letter {
  char: string;
  body: Group;
  state: State;
  /** Its middle when it hangs on the wall. */
  hx: number; hy: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Forwards, sideways, and round like the hand of a clock. */
  a: number; b: number; c: number;
  va: number; vb: number; vc: number;
  /** From the middle to its edge, and up to its nail. */
  half: number; nail: number; wide: number;
  size: number;
  /** 0 is flat paint, 1 is a solid letter. */
  grown: number; vg: number;
  since: number; hit: number;
}

/** Reads a path from the font: only M, L, H, V, Q, C and Z occur. */
function outline(path: string) {
  const s = new ShapePath();
  let x = 0, y = 0;
  for (const [, op, rest] of path.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const n = (rest.match(/-?\d+(\.\d+)?/g) ?? []).map((v) => Number(v) / EM);
    const step = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 }[op]!;
    for (let i = 0; step && i < n.length; i += step) {
      const p = n.slice(i, i + step);
      if (op === "H") p.push(y);
      if (op === "V") p.unshift(x);
      [x, y] = p.slice(-2);
      if (op === "M" && !i) s.moveTo(x, y);
      else if (op === "Q") s.quadraticCurveTo(p[0], p[1], x, y);
      else if (op === "C") s.bezierCurveTo(p[0], p[1], p[2], p[3], x, y);
      else s.lineTo(x, y);
    }
  }
  return s.toShapes(false);
}

/** "Building is exciting." as solid letters on the wall. They can be taken off it, and they always go back. */
export async function hangLetters({ holder, words, floor, dark: night, calm, onLost, onBack }: Parts) {
  let dark = night;
  const canvas = document.createElement("canvas");
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0);
  // Checking the shaders makes the page wait for the graphics card.
  renderer.debug.checkShaderErrors = import.meta.env?.DEV ?? false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 6, 40);
  const face = new MeshStandardMaterial({ roughness: 0.5 });
  /** Lacquer by day, like the front. At night it is brass, which catches the torch. */
  const edge = new MeshStandardMaterial({ roughness: 0.38 });
  const shadow = makeShadow(renderer, scene);

  const lamp = new SpotLight("#fff1dc", 1, 0, 1, 1, 0);
  // The light that the room itself gives back, less of it from below. Reflections would hold the page up for half a second.
  const room = new HemisphereLight();
  scene.add(lamp, lamp.target, room);

  /* ---------- the letters ---------- */
  const solids = new Map<string, { geometry: ExtrudeGeometry; mx: number; my: number; w: number; h: number }>();
  const solid = (char: string) => {
    let s = solids.get(char);
    if (s) return s;
    const geometry = new ExtrudeGeometry(outline(GLYPHS[char]), { depth: THICK - 0.02, bevelThickness: 0.01, bevelSize: 0.009, bevelOffset: -0.009, bevelSegments: 3, curveSegments: 9 });
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    s = { geometry, mx: (min.x + max.x) / 2, my: (min.y + max.y) / 2, w: max.x - min.x, h: max.y - min.y };
    geometry.translate(-s.mx, -s.my, 0.01);
    solids.set(char, s);
    return s;
  };
  const letters: Letter[] = [];
  const spots: { node: Text; at: number; char: string }[] = [];
  const walk = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode as Text;
    [...node.data].forEach((char, at) => GLYPHS[char] && spots.push({ node, at, char }));
  }
  for (const { char } of spots) {
    const mesh = new Mesh(solid(char).geometry, [face, edge]);
    const body = new Group();
    body.rotation.order = "ZYX";
    body.add(mesh);
    scene.add(body);
    letters.push({ char, body, state: "wall", hx: 0, hy: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, c: 0, va: 0, vb: 0, vc: 0, half: 0, nail: 0, wide: 0, size: 1, grown: calm ? 1 : 0, vg: 0, since: 0, hit: 0 });
    await new Promise((go) => setTimeout(go));
  }

  /* ---------- where everything is on the page ---------- */
  let W = 1, H = 1, ground = -6, lean = 0, sharp = Math.min(2, window.devicePixelRatio || 1);
  const eye = { x: 0, y: 0 };
  const measure = () => {
    const r = holder.getBoundingClientRect();
    W = Math.max(1, r.width) / UNIT;
    H = Math.max(1, r.height) / UNIT;
    ground = Math.max(-H, (r.top - floor.getBoundingClientRect().bottom) / UNIT);
    const size = parseFloat(getComputedStyle(words).fontSize);
    const range = document.createRange();
    spots.forEach(({ node, at, char }, i) => {
      range.setStart(node, at);
      range.setEnd(node, at + 1);
      const q = range.getBoundingClientRect();
      const l = letters[i], s = solid(char), k = size / UNIT;
      l.size = k;
      l.hx = (q.left - r.left) / UNIT + s.mx * k;
      l.hy = -((q.top - r.top) / UNIT + ASCENT * k) + s.my * k;
      l.half = (s.h / 2) * k;
      l.wide = (s.w / 2) * k;
      l.nail = l.half * 0.8;
      if (l.state === "wall") {
        l.x = l.hx;
        l.y = l.hy;
      }
    });
    shadow.size(W, H, UNIT);
    renderer.setPixelRatio(sharp);
    renderer.setSize(r.width, r.height);
    // The eye is lower than the words, so their undersides show.
    eye.x = W / 2;
    eye.y = letters.length ? letters[0].hy - Math.min(1.7, H * 0.2) : -H / 2;
    camera.position.set(eye.x, eye.y, AWAY);
    const n = camera.near / AWAY;
    camera.projectionMatrix.makePerspective(-eye.x * n, (W - eye.x) * n, -eye.y * n, (-H - eye.y) * n, camera.near, camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  /** From the page to a point at this distance from the wall. */
  const reach = (x: number, y: number, z: number) => {
    const k = (AWAY - z) / AWAY;
    return { x: eye.x + (x / UNIT - eye.x) * k, y: eye.y + (-y / UNIT - eye.y) * k };
  };

  const light = { x: 0, y: 0 };
  const paint = () => {
    const css = getComputedStyle(holder);
    const ink = new Color(css.color);
    face.color.copy(ink);
    // At night the words can still be read where the torch isn't.
    face.emissive.copy(ink);
    face.emissiveIntensity = dark ? 0.42 : 0.2;
    edge.color.copy(dark ? new Color("#c9964f") : ink.clone().multiplyScalar(0.86));
    edge.metalness = dark ? 0.35 : 0;
    room.color.set(dark ? "#c4bcb0" : "#fffaf2");
    room.groundColor.set(dark ? "#20242c" : "#8d7a70");
    room.intensity = dark ? 0.8 : 1.5;
    const u = shadow.material.uniforms;
    u.colour.value.set(dark ? "#020305" : "#4a262a").convertLinearToSRGB();
    u.much.value = dark ? 0.72 : 0.5;
    u.reach.value = dark ? 5 : 0;
    shadow.soften(dark ? 11 : 17);
    lamp.color.set(dark ? "#ffdfb8" : "#fff1dc");
    lamp.intensity = dark ? 1.7 : 1.35;
    lamp.angle = dark ? 0.62 : 1.02;
  };
  const shine = () => {
    lamp.position.set(light.x, light.y + (dark ? -0.5 : 0.7), dark ? 4.6 : 5.6);
    lamp.target.position.set(light.x + (W / 2 - light.x) * (dark ? 0.05 : 0.35), light.y - (dark ? -0.2 : 0.6), 0);
  };

  /* ---------- how they move ---------- */
  let held: Letter | null = null;
  const hand = { x: 0, y: 0 };
  let now = 0;
  const loosen = (l: Letter, vx: number, vy: number, vz: number, spin: number) => {
    l.state = "loose";
    l.since = now;
    l.vx = vx;
    l.vy = vy;
    l.vz = vz;
    l.va = (Math.random() - 0.5) * 5;
    l.vb = (Math.random() - 0.5) * 6;
    l.vc = spin;
  };
  /** Something heavy flies past at x, y. What hangs there is shaken, or comes off. */
  const strike = (x: number, y: number, r: number, vx: number, vy: number, by?: Letter) => {
    const speed = Math.hypot(vx, vy);
    if (speed < 1.6) return false;
    let any = false;
    for (const l of letters) {
      if (l === by || l.state === "held" || l.state === "back" || now - l.hit < 0.24) continue;
      const dx = l.x - x, dy = l.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > r + Math.min(l.half, l.wide * 1.3) * 0.9) continue;
      l.hit = now;
      any = true;
      if (speed > 8 || l.state === "loose") loosen(l, vx * 0.42 + (dx / d) * 2, vy * 0.42 + 2.2, 1.4 + Math.random(), -vx * 0.35);
      else {
        l.vc -= vx * 0.5;
        l.va += speed * 0.4;
        l.vz += speed * 0.12;
      }
    }
    return any;
  };

  const TAU = Math.PI * 2;
  const move = (l: Letter, dt: number) => {
    let busy = false;
    if (l.grown !== 1) {
      l.vg += ((1 - l.grown) * 190 - l.vg * 15) * dt;
      l.grown += l.vg * dt;
      if (Math.abs(1 - l.grown) + Math.abs(l.vg) < 0.004) l.grown = 1;
      busy = true;
    }
    if (l.state === "held") {
      const k = 1 - Math.exp(-dt * 20);
      const px = l.x, py = l.y;
      l.x += (hand.x - l.x) * k;
      l.y += (hand.y - l.y) * k;
      l.z += (1.1 - l.z) * k;
      l.vx += ((l.x - px) / dt - l.vx) * 0.3;
      l.vy += ((l.y - py) / dt - l.vy) * 0.3;
      l.vc += (-l.vx * 0.09 - l.c) * 130 * dt - l.vc * 11 * dt;
      l.vb += (l.vx * 0.05 - l.b) * 130 * dt - l.vb * 11 * dt;
      l.va += (l.vy * -0.04 - l.a) * 130 * dt - l.va * 11 * dt;
      l.a += l.va * dt;
      l.b += l.vb * dt;
      l.c += l.vc * dt;
      strike(l.x, l.y, l.half * 0.7, l.vx, l.vy, l);
      return true;
    }
    if (l.state === "loose") {
      l.vy -= GRAVITY * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.z += l.vz * dt;
      l.a += l.va * dt;
      l.b += l.vb * dt;
      l.c += l.vc * dt;
      if (l.z < 0.1) {
        l.z = 0.1;
        l.vz = Math.abs(l.vz) * 0.4;
      }
      if (l.z > 2.2) l.vz -= 6 * dt;
      if (l.x < l.wide || l.x > W - l.wide) {
        l.x = Math.max(l.wide, Math.min(W - l.wide, l.x));
        l.vx *= -0.55;
        l.vc *= -0.6;
      }
      // Lying down it is lower than standing up.
      const low = Math.abs(Math.cos(l.c)) * l.half + Math.abs(Math.sin(l.c)) * l.wide;
      // Closer to the visitor the edge of the page is higher up.
      const base = eye.y + ((ground - eye.y) * (AWAY - l.z)) / AWAY;
      if (l.y < base + low) {
        l.y = base + low;
        const hard = l.vy < -1.5;
        l.vy = hard ? -l.vy * 0.4 : 0;
        l.vx *= hard ? 0.75 : Math.exp(-dt * 5);
        l.vz *= 0.6;
        l.vc = hard ? l.vc * 0.5 - l.vx * 0.6 : l.vc * Math.exp(-dt * 6) - Math.sin(l.c * 2) * dt * 14;
        l.va *= hard ? 0.4 : Math.exp(-dt * 9);
        l.vb *= hard ? 0.4 : Math.exp(-dt * 9);
        l.a *= Math.exp(-dt * 7);
        l.b *= Math.exp(-dt * 7);
      }
      strike(l.x, l.y, l.half * 0.6, l.vx, l.vy, l);
      if (now - l.since > 2.3) {
        l.state = "back";
        l.a -= Math.round(l.a / TAU) * TAU;
        l.b -= Math.round(l.b / TAU) * TAU;
        l.c -= Math.round(l.c / TAU) * TAU;
        l.vz += 2.4;
      }
      return true;
    }
    if (l.state === "back") {
      const dx = l.hx - l.x, dy = l.hy - l.y, far = Math.hypot(dx, dy);
      l.vx += (dx * 70 - l.vx * 13) * dt;
      l.vy += (dy * 70 - l.vy * 13) * dt;
      l.vz += ((Math.min(1, far) * 0.9 - l.z) * 90 - l.vz * 15) * dt;
      l.va += (-l.a * 80 - l.va * 13) * dt;
      l.vb += (-l.b * 80 - l.vb * 13) * dt;
      l.vc += (-l.c * 80 - l.vc * 13) * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.z = Math.max(0, l.z + l.vz * dt);
      l.a += l.va * dt;
      l.b += l.vb * dt;
      l.c += l.vc * dt;
      if (far < 0.025 && Math.hypot(l.vx, l.vy) < 0.5) {
        l.state = "wall";
        l.x = l.hx;
        l.y = l.hy;
        // It hits its nail, and the ones beside it feel that.
        for (const o of letters) if (o !== l && o.state === "wall" && Math.hypot(o.hx - l.hx, o.hy - l.hy) < l.size) o.vc += (o.hx > l.hx ? -1 : 1) * 0.7;
      }
      return true;
    }
    const rest = nod(l);
    if (Math.abs(l.a) + Math.abs(l.b) + Math.abs(l.c - rest) + Math.abs(l.z) + (Math.abs(l.va) + Math.abs(l.vb) + Math.abs(l.vc) + Math.abs(l.vz)) * 0.05 < 0.002) {
      l.c = rest;
      l.a = l.b = l.z = l.va = l.vb = l.vc = l.vz = 0;
      return busy;
    }
    // It swings on its nail, and it can't go through the wall.
    l.vc += ((rest - l.c) * (rest ? 30 : 95) - l.vc * 4.6) * dt;
    l.va += (-l.a * 160 - l.va * 9) * dt;
    l.vb += (-l.b * 160 - l.vb * 9) * dt;
    l.vz += (-l.z * 160 - l.vz * 11) * dt;
    l.a += l.va * dt;
    l.b += l.vb * dt;
    l.c += l.vc * dt;
    l.z += l.vz * dt;
    if (l.z < 0) {
      l.z = 0;
      l.vz *= -0.3;
    }
    return true;
  };

  /** Asleep, every letter leans its own way, one after another. */
  let nodded = Infinity;
  const nod = (l: Letter) => {
    const i = letters.indexOf(l);
    return now > nodded + i * 0.22 ? (i % 2 ? 1 : -1) * (0.13 + ((i * 5) % 4) * 0.05) : 0;
  };
  /** How deeply they breathe in their sleep, and until when. After that everything rests, the graphics card too. */
  let breath = 0, sleepy = 0;
  const pose = () => {
    letters.forEach((l, i) => {
      const air = breath && breath * (0.5 - 0.5 * Math.cos(now * 1.25 - i * 0.24));
      const on = l.state === "wall";
      const { body } = l;
      // On the wall it turns round its nail, everywhere else round its middle.
      body.position.set(l.x + lean + (on ? Math.sin(l.c) * l.nail : 0), l.y + (on ? (1 - Math.cos(l.c)) * l.nail : 0), l.z + (Math.abs(Math.sin(l.a)) * l.half + Math.abs(Math.sin(l.b)) * l.wide) * (on ? 1 : 0.5) + (on ? air * 0.14 : 0));
      body.rotation.set(l.a, l.b, l.c);
      body.scale.set(l.size, l.size, l.size * Math.max(0.004, l.grown) * (1 + air * 0.7));
    });
  };

  /* ---------- drawn only when something has changed ---------- */
  let frame = 0, last = 0, seen = true, lost = false, revived = false, gone = false, fresh = true;
  const slow: number[] = [];
  let wave: { l: Letter; when: number }[] = [];
  const draw = () => {
    if (lost || gone) return;
    shine();
    pose();
    shadow.draw(lamp.position);
    renderer.render(scene, camera);
  };
  const tick = (t: number) => {
    frame = 0;
    if (gone || lost || !seen) return;
    const real = last ? t - last : 16;
    last = t;
    // A slow graphics card gets fewer pixels instead of fewer frames.
    if (real < 200) {
      slow.push(real);
      if (slow.length > 24) slow.shift();
      if (slow.length === 24 && sharp > 1 && [...slow].sort((p, q) => p - q)[12] > 25) {
        slow.length = 0;
        sharp = Math.max(1, sharp - 0.5);
        renderer.setPixelRatio(sharp);
      }
    }
    const dt = Math.min(0.032, Math.max(0.001, real / 1000));
    now += dt;
    let busy = wave.length > 0;
    const deep = now < sleepy ? 1 : 0;
    if (deep || breath) {
      breath += (deep - breath) * Math.min(1, dt * (deep ? 0.6 : 7));
      if (!deep && breath < 0.01) breath = 0;
      busy = true;
    }
    wave = wave.filter(({ l, when }) => {
      if (now < when) return true;
      l.vg = 7;
      l.grown = 0.01;
      return false;
    });
    const waiting = new Set(wave.map((w) => w.l));
    for (const l of letters) if (!waiting.has(l)) for (let i = 0; i < 2; i++) if (move(l, dt / 2)) busy = true;
    draw();
    fresh = false;
    if (busy) wake();
    else last = 0;
  };
  const wake = () => {
    if (!frame && !gone && !lost && seen) frame = requestAnimationFrame(tick);
  };

  const find = (x: number, y: number) => {
    let best: Letter | null = null, near = 1e9;
    for (const l of letters) {
      const p = reach(x, y, l.z + 0.2);
      const dx = Math.abs(p.x - lean - l.x), dy = Math.abs(p.y - l.y);
      const room = l.char === "." ? 0.12 : 0.03;
      if (dx > l.wide + room || dy > l.half + room || dx + dy > near) continue;
      near = dx + dy;
      best = l;
    }
    return best;
  };

  const onFly = (e: Event) => {
    const f = (e as CustomEvent<Flight>).detail;
    const r = holder.getBoundingClientRect();
    if (calm || !seen) return;
    if (strike((f.x - r.left) / UNIT, (r.top - f.y) / UNIT, f.r / UNIT, f.vx / UNIT, -f.vy / UNIT)) wake();
  };
  let was = window.scrollY;
  const onScroll = () => {
    const by = window.scrollY - was;
    was = window.scrollY;
    if (calm || !seen || Math.abs(by) < 2) return;
    letters.forEach((l, i) => {
      if (l.state === "wall") l.vc += Math.max(-0.5, Math.min(0.5, by * 0.004)) * (0.6 + ((i * 7) % 5) / 6);
    });
    wake();
  };
  const seeing = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    last = 0;
    wake();
  });
  const sized = new ResizeObserver(() => {
    if (lost) return;
    measure();
    wake();
    if (!fresh) draw();
  });
  const lose = (e: Event) => {
    e.preventDefault();
    lost = true;
    onLost();
  };
  const restore = () => {
    lost = false;
    revived = true;
    last = 0;
    measure();
    draw();
    onBack();
  };

  measure();
  light.x = W * 0.3;
  light.y = -H * 0.3;
  paint();
  pose();
  shine();
  try {
    // Not for ever: a driver that never says it is ready still draws.
    await Promise.race([renderer.compileAsync(scene, camera), new Promise((go) => setTimeout(go, 5000))]);
  } catch {
    // Compiled on the first frame then.
  }
  holder.replaceChildren(canvas);
  draw();
  canvas.addEventListener("webglcontextlost", lose);
  canvas.addEventListener("webglcontextrestored", restore);
  window.addEventListener("aion:fly", onFly);
  window.addEventListener("scroll", onScroll, { passive: true });
  seeing.observe(holder);
  sized.observe(holder);

  return {
    /** The flat words become solid one after another. With `drop` the full stop falls off its nail at the end. */
    rise(drop: boolean) {
      if (calm) return;
      wave = letters.map((l, i) => ({ l, when: now + 0.1 + i * 0.045 }));
      if (drop) {
        const dot = letters[letters.length - 1];
        window.setTimeout(() => {
          if (gone || dot.state !== "wall") return;
          loosen(dot, 0.5, 1.5, 1.2, -3);
          wake();
        }, 1900);
      }
      wake();
    },
    sleep(on: boolean) {
      if (calm) return;
      sleepy = on ? now + 90 : 0;
      nodded = on ? now + 0.9 : Infinity;
      // Awake with a start.
      if (!on)
        for (const l of letters) {
          l.vz += 3.4;
          l.vc += (Math.random() - 0.5) * 5;
        }
      wake();
    },
    aim(x: number, y: number, slide: number) {
      light.x = x / UNIT;
      light.y = -y / UNIT;
      lean = slide / UNIT;
      wake();
    },
    over: (x: number, y: number) => !calm && find(x, y) !== null,
    grab(x: number, y: number) {
      const l = calm ? null : find(x, y);
      if (!l) return false;
      held = l;
      l.state = "held";
      l.vx = l.vy = 0;
      const p = reach(x, y, 1.1);
      hand.x = p.x - lean;
      hand.y = p.y;
      wake();
      return true;
    },
    carry(x: number, y: number) {
      const p = reach(x, y, 1.1);
      hand.x = p.x - lean;
      hand.y = p.y;
      wake();
    },
    /** Let go. A press without a move knocks the letter off its nail. */
    drop(pressed: boolean) {
      if (!held) return;
      const l = held;
      held = null;
      const cap = (v: number) => Math.max(-22, Math.min(22, v));
      if (pressed) loosen(l, (Math.random() - 0.5) * 5, 5, 2, (Math.random() - 0.5) * 9);
      else loosen(l, cap(l.vx), cap(l.vy), 0.6, -cap(l.vx) * 0.4);
      wake();
    },
    /** One of them sounds, counted from the left: it jumps out a little and swings on its nail. */
    ring(i: number) {
      const l = letters[i];
      if (calm || l?.state !== "wall") return;
      l.vz += 2.6;
      l.vc += (i % 2 ? 1 : -1) * 0.9;
      wake();
    },
    dim(next: boolean) {
      if (next === dark) return;
      dark = next;
      paint();
      draw();
    },
    close() {
      gone = true;
      cancelAnimationFrame(frame);
      seeing.disconnect();
      sized.disconnect();
      window.removeEventListener("aion:fly", onFly);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
      canvas.remove();
      // After a crash of the graphics driver three still holds names from before it. Losing the context frees everything anyway.
      if (revived) return renderer.forceContextLoss();
      solids.forEach((s) => s.geometry.dispose());
      for (const d of [face, edge, lamp, room, shadow]) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Letters = Awaited<ReturnType<typeof hangLetters>>;
