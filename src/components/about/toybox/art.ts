import { ICON_BOX, TOOL_ICONS } from "../../../data/tool-icons";
import { seeded } from "./pack";

export interface Point {
  x: number;
  y: number;
}
/** Paint for one group of tools: the block, and what is printed on it. */
interface Paint {
  face: string;
  ink: string;
}
export interface Look {
  paint: Paint[];
  /** The floor, its far end, the gaps between the boards and the strip along the wall. */
  floor: [string, string];
  gap: string;
  skirt: [string, string];
  /** What an empty plate is painted. */
  plate: Paint;
  shadow: number;
  /** How dark it gets away from the lamp. */
  dusk: string;
  far: number;
  /** Around the block that is being talked about. */
  ring: string;
}

const claret = { face: "#9c2443", ink: "#ffeadb" };
const blue = { face: "#a9cde2", ink: "#3b1222" };
const gold = { face: "#e5a02c", ink: "#3d1020" };
const cream = { face: "#fbf0da", ink: "#94203f" };
/** Wrapping paper, for what isn't learned yet. */
const paper = { face: "#c79a68", ink: "#4a2a17" };

export const LOOKS: Record<"light" | "dark", Look> = {
  light: {
    paint: [claret, blue, { face: "#4b1730", ink: "#f6c777" }, gold, cream, paper],
    floor: ["#d9a45c", "#b97f3f"],
    gap: "rgba(84, 40, 20, 0.4)",
    skirt: ["#fffaf0", "#d8c8ae"],
    plate: { face: "#7d1b35", ink: "#ffeadb" },
    shadow: 0.34,
    dusk: "60, 24, 20",
    far: 0.13,
    ring: "#fffaf0",
  },
  dark: {
    paint: [{ face: "#86243d", ink: "#f7e6da" }, { face: "#8fb0c4", ink: "#141a24" }, { face: "#2f3d52", ink: "#ecd2a2" }, { face: "#c9964a", ink: "#23160c" }, { face: "#eadfca", ink: "#7a1f36" }, paper],
    floor: ["#74482b", "#4a2b19"],
    gap: "rgba(12, 2, 8, 0.55)",
    skirt: ["#3b4452", "#171b22"],
    plate: { face: "#6b4227", ink: "#fff1d8" },
    shadow: 0.62,
    dusk: "8, 10, 14",
    far: 0.56,
    ring: "#f0dcb4",
  },
};

/** The name on the block. What stands in brackets is told when it is pressed. */
export const shortName = (skill: string) => skill.replace(/ \(.+/, "");

const mix = (hex: string, with_: number, much: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (with_ - v) * much));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};
/** Paint in more or less light, from -1 to 1. */
export const shade = (hex: string, light: number) => (light < 0 ? mix(hex, 16, -light) : mix(hex, 255, light));

export const sheet = (w: number, h: number, sharp: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * sharp));
  canvas.height = Math.max(1, Math.round(h * sharp));
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width / w, canvas.height / h);
  return { canvas, ctx };
};

const ruler = document.createElement("canvas").getContext("2d")!;
export function textWidth(text: string, size: number) {
  ruler.font = `${size}px Rakkas, Georgia, serif`;
  return ruler.measureText(text).width;
}

/** One block seen from the front: paint worn at the edges, some grain, and a printed logo and name. */
export function drawFace(skill: string, w: number, h: number, paint: Paint, kind: "plank" | "cube", wrapped: boolean, sharp: number) {
  const { canvas, ctx } = sheet(w, h, sharp);
  const random = seeded([...skill].reduce((n, c) => n * 31 + c.charCodeAt(0), 7));
  const r = wrapped ? 2 : Math.min(6, h * 0.13);
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.clip();
  ctx.fillStyle = paint.face;
  ctx.fillRect(0, 0, w, h);

  if (wrapped) {
    // Creased paper with a folded flap.
    for (let i = 0; i < 9; i++) {
      const x = random() * w;
      const y = random() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * w, y + (random() - 0.5) * h);
      ctx.lineTo(x + (random() - 0.5) * w * 0.7, y + (random() - 0.5) * h);
      ctx.fillStyle = i % 2 ? "rgba(255, 236, 200, 0.13)" : "rgba(70, 34, 10, 0.09)";
      ctx.fill();
    }
  } else {
    ctx.lineWidth = 1;
    for (let y = random() * 4; y < h; y += 2.5 + random() * 4.5) {
      const sway = (random() - 0.5) * 5;
      ctx.beginPath();
      ctx.moveTo(-2, y);
      ctx.bezierCurveTo(w * 0.3, y + sway, w * 0.6, y - sway, w + 2, y + sway * 0.5);
      ctx.strokeStyle = random() < 0.5 ? `rgba(40, 10, 10, ${0.05 + random() * 0.06})` : `rgba(255, 255, 255, ${0.05 + random() * 0.07})`;
      ctx.stroke();
    }
  }
  const sheen = ctx.createLinearGradient(0, 0, 0, h);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.2)");
  sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(1, "rgba(40, 8, 16, 0.16)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  const name = shortName(skill);
  const [bx, by, box] = ICON_BOX[skill] ?? [0, 0, 24];
  const logo = new Path2D(TOOL_ICONS[skill]);
  const print = (dy: number, color: string) => {
    ctx.fillStyle = color;
    const icon = (x: number, y: number, size: number) => {
      ctx.save();
      ctx.translate(x, y + dy);
      ctx.scale(size / box, size / box);
      ctx.translate(-bx, -by);
      ctx.fill(logo);
      ctx.restore();
    };
    ctx.textBaseline = "alphabetic";
    if (kind === "cube") {
      const size = h * 0.44;
      const fit = Math.min(h * 0.27, (h * 0.27 * (w * 0.84)) / textWidth(name, h * 0.27));
      ctx.font = `${fit}px Rakkas, Georgia, serif`;
      ctx.textAlign = "center";
      icon(w / 2 - size / 2, h * 0.13, size);
      ctx.fillText(name, w / 2, h * 0.86 + dy);
    } else {
      const size = h * 0.52;
      const text = h * 0.5;
      const gap = h * 0.18;
      const all = size + gap + textWidth(name, text);
      ctx.font = `${text}px Rakkas, Georgia, serif`;
      ctx.textAlign = "left";
      icon((w - all) / 2, (h - size) / 2, size);
      ctx.fillText(name, (w - all) / 2 + size + gap, h * 0.665 + dy);
    }
  };

  if (wrapped) string(ctx, w, h, kind);
  // Pressed into the wood a little, so the lower edge catches the light.
  print(0.9, wrapped ? "rgba(255, 240, 210, 0.4)" : "rgba(255, 255, 255, 0.28)");
  print(0, paint.ink);

  // Rounded over edges: light from above, dark below.
  ctx.lineWidth = 3;
  const rim = ctx.createLinearGradient(0, 0, 0, h);
  rim.addColorStop(0, "rgba(255, 255, 255, 0.5)");
  rim.addColorStop(0.3, "rgba(255, 255, 255, 0.12)");
  rim.addColorStop(0.7, "rgba(40, 6, 16, 0.12)");
  rim.addColorStop(1, "rgba(40, 6, 16, 0.42)");
  ctx.strokeStyle = rim;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.stroke();
  return canvas;
}

/** Baker's twine around a parcel, with a bow where it crosses. */
function string(ctx: CanvasRenderingContext2D, w: number, h: number, kind: "plank" | "cube") {
  const x = kind === "cube" ? w * 0.13 : h * 0.24;
  const y = kind === "cube" ? h * 0.1 : h * 0.13;
  const twine = (path: () => void, width: number) => {
    ctx.lineCap = "round";
    for (const [color, wide, dash] of [["rgba(50, 20, 8, 0.3)", width + 2, []], ["#f7ead2", width, []], ["#a82a4b", width, [2.4, 3.4]]] as [string, number, number[]][]) {
      ctx.beginPath();
      path();
      ctx.setLineDash(dash);
      ctx.lineCap = dash.length ? "butt" : "round";
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.stroke();
    }
    ctx.setLineDash([]);
  };
  const s = Math.min(h * 0.2, 13);
  twine(() => { ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.moveTo(0, y); ctx.lineTo(w, y); }, 2.2);
  twine(() => {
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - s, y - s * 0.9, x - s * 1.2, y + s * 0.7, x, y);
    ctx.bezierCurveTo(x + s * 1.2, y - s * 0.9, x + s * 1.3, y + s * 0.8, x, y);
    ctx.moveTo(x, y);
    ctx.lineTo(x + s * 0.7, y + s * 1.1);
  }, 1.8);
}

/** A soft dark shape for a block's shadow on the wall. `pad` is how far it runs past the block. */
export function drawShadow(w: number, h: number, soft: number) {
  const pad = soft * 1.6;
  const { canvas, ctx } = sheet(w + pad * 2, h + pad * 2, 0.5);
  // Drawn out of sight, so only the blur lands on the sheet.
  ctx.shadowColor = "rgb(40, 10, 18)";
  ctx.shadowBlur = soft * 0.5;
  ctx.shadowOffsetX = 2000;
  ctx.fillRect(pad - (2000 * (w + pad * 2)) / canvas.width, pad, w, h);
  return { canvas, pad };
}
