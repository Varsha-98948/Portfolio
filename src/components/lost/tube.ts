import { paint } from "./pictures";

const VERTEX = "attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}";
/** A picture as a tube shows it: bulged, in lines, with snow where the signal is weak. */
const FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 p;
uniform sampler2D pic;
uniform float time, signal, colour, roll, warm, rows;
float hash(vec2 v) { vec3 q = fract(vec3(v.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 q = p * (1.0 + 0.075 * p.yx * p.yx + 0.025);
  // Switched on, the picture opens from a bright line.
  float open = max(0.004, warm * warm * (3.0 - 2.0 * warm));
  q.y /= open;
  float weak = 1.0 - signal;
  float line = floor((q.y * 0.5 + 0.5) * rows);
  float tick = floor(time * 24.0);
  float edge = smoothstep(1.02, 0.84, abs(q.x)) * smoothstep(1.02, 0.84, abs(q.y * open));
  float tear = smoothstep(0.93 - weak * 0.4, 1.0, hash(vec2(floor(q.y * 5.0 + time * 1.3), tick)));
  q.x += (hash(vec2(line, tick)) - 0.5) * (0.004 + weak * 0.12) + tear * weak * 0.35;
  vec2 uv = q * 0.5 + 0.5;
  uv.y = fract(uv.y + roll);
  float split = 0.0016 + weak * 0.012;
  vec3 c = vec3(texture2D(pic, uv + vec2(split, 0.0)).r, texture2D(pic, uv).g, texture2D(pic, uv - vec2(split, 0.0)).b);
  float grey = dot(c, vec3(0.3, 0.55, 0.15));
  c = colour < 0.5 ? vec3(grey) * vec3(0.95, 1.0, 1.04) : colour < 1.5 ? mix(vec3(grey), c, 1.12) : mix(vec3(0.17, 0.02, 0.07), vec3(1.0, 0.82, 0.5), grey);
  vec2 cell = floor(vec2((q.x * 0.5 + 0.5) * rows * 1.1, line));
  float snow = hash(cell + tick * vec2(17.0, 59.0));
  snow = snow * snow * 1.05 + 0.05 * hash(vec2(line, tick + 7.0));
  c = mix(c, vec3(snow) * vec3(0.96, 0.98, 1.05), clamp(weak * 1.25 - 0.04, 0.035, 0.93));
  // The bar of a slightly wrong mains frequency, and the lines.
  c *= 0.93 + 0.14 * smoothstep(0.0, 0.5, abs(fract(uv.y * 0.6 - time * 0.11) - 0.5));
  c *= 0.82 + 0.24 * sin((q.y * 0.5 + 0.5) * rows * 6.28318);
  c *= edge * (1.12 - 0.42 * dot(p, p) * 0.6);
  c += vec3(1.0, 0.96, 0.9) * (1.0 - warm) * 1.6 * edge * smoothstep(1.0, 0.4, abs(q.y));
  gl_FragColor = vec4(c * step(abs(q.y), 1.0) + vec3(0.02, 0.012, 0.018), 1.0);
}`;

export interface Tube {
  tune: (channel: number) => void;
  colour: (kind: number) => void;
  /** A knock on the set or a touch of the aerial. Channel 1 gets a clear picture from it for a moment. */
  jolt: (much: number) => void;
  /** Something flies past and gets in the way of the signal. */
  disturb: (much: number) => void;
  wake: () => void;
  close: () => void;
}

/** Without a hand on it for this long, the picture holds still. */
const IDLE = 20000;
/** How well each channel comes in. */
const STRENGTH = [0, 0.97, 0.95, 0.97, 0.95, 0.97];

export function openTube(canvas: HTMLCanvasElement, glow: HTMLElement, first: number, calm: boolean): Tube | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const shader = (type: number, code: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  };
  let at: Record<string, WebGLUniformLocation | null> = {};
  let sheets: (WebGLTexture | null)[] = [];
  const setUp = () => {
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(["time", "signal", "colour", "roll", "warm", "rows"].map((name) => [name, gl.getUniformLocation(program, name)]));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    sheets = [];
  };
  setUp();

  let channel = first, colour = 1, signal = 0, warm = calm ? 1 : 0, roll = 0, spin = 0, clear = 0, noise = 0;
  let frame = 0, last = 0, drawn = 0, touched = performance.now(), seen = true, gone = false;

  const draw = (now: number) => {
    if (gl.isContextLost()) return;
    const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)), h = Math.round(canvas.clientHeight * Math.min(2, devicePixelRatio || 1));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, sheets[channel] ?? null);
    const rows = Math.min(170, canvas.clientHeight / 2);
    const values = { time: (now / 1000) % 1000, signal: sheets[channel] ? signal : 0, colour, roll, warm, rows };
    for (const [name, value] of Object.entries(values)) gl.uniform1f(at[name], value);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    glow.style.opacity = String((warm * (0.82 + Math.random() * (0.06 + (1 - signal) * 0.16))).toFixed(2));
  };
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    warm = Math.min(1, warm + dt * 1.9);
    noise *= Math.exp(-dt * 3.2);
    const wish = Math.max(0, (now < clear ? 1 : STRENGTH[channel]) - noise);
    signal += (wish - signal) * (1 - Math.exp(-dt * (wish > signal ? 5.5 : 7)));
    spin *= Math.exp(-dt * 2.4);
    roll = (((roll + spin * dt) % 1) + 1) % 1;
    // It locks again on the nearest whole picture.
    if (Math.abs(spin) < 0.5) roll += ((roll > 0.5 ? 1 : 0) - roll) * (1 - Math.exp(-dt * 9));
    if (now - drawn > 30) {
      drawn = now;
      draw(now);
    }
    if (now - touched < IDLE) run();
  };
  const run = () => {
    if (frame || gone || !seen || calm) return;
    frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    touched = performance.now();
    if (!frame) last = touched;
    run();
  };
  const show = () => {
    if (!calm || gone) return wake();
    signal = channel ? 1 : 0.12;
    warm = 1;
    draw(4000);
  };

  const tune = (to: number) => {
    channel = to;
    signal = 0;
    clear = 0;
    spin = calm ? 0 : 2.6;
    show();
    if (sheets[to]) return;
    void paint(to).then(
      (sheet) => {
        if (gone || gl.isContextLost()) return;
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sheet);
        for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
        sheets[to] = t;
        show();
      },
      // A picture that doesn't arrive leaves the snow, and the link over it still works.
      () => {}
    );
  };

  const watch = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) show();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  watch.observe(canvas);
  const resized = new ResizeObserver(() => draw(calm ? 4000 : performance.now()));
  resized.observe(canvas);
  const onLost = (e: Event) => e.preventDefault();
  const onBack = () => {
    setUp();
    tune(channel);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onBack);
  tune(first);

  return {
    tune,
    colour: (kind) => {
      colour = kind;
      show();
    },
    jolt: (much) => {
      if (calm) {
        if (channel) return;
        signal = 1;
        return draw(4000);
      }
      spin = Math.max(spin, much * 1.6);
      if (channel) noise = Math.max(noise, much * 0.5);
      else if (much > 0.3) clear = performance.now() + 3400;
      wake();
    },
    disturb: (much) => {
      noise = Math.max(noise, much);
      if (much > 0.6) spin = Math.max(spin, 1.4);
      wake();
    },
    wake,
    close: () => {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      resized.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onBack);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
