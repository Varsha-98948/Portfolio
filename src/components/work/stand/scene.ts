import {
  BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, NeutralToneMapping, NoBlending, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, ShadowMaterial, Shape,
  ShapeGeometry, SphereGeometry, SpotLight, TorusGeometry, TubeGeometry, UniformsLib, UniformsUtils, Vector2, Vector3, WebGLRenderer, type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FAR, NEAR, softenShadows } from "../../about/shelf/soft";
import { blot, worn } from "../../about/shelf/textures";
import { AWAY, CARD, EYE, REACH, spot, TOP, TURN, WALL, type Pose } from "./rail";

interface StandParts {
  /** Gets the canvas as its only child, and covers the whole gallery. */
  holder: HTMLElement;
  /** Stands where the post is at eye level, and is one unit wide. */
  origin: HTMLElement;
  colors: { field: string; accent: string }[];
  dark: boolean;
  onLost: () => void;
  onBack: () => void;
}

/**
 * What the metal and the enamel reflect: a dim room with a window, a tall lamp and a lamp behind the visitor.
 * It is worked out in the shader. A drawn room needs three's own blur, which some computers take seconds to prepare.
 */
const ROOM = /* glsl */ `
  uniform float roomLight;
  float panel(vec3 d, vec3 n, vec2 size, float blur) {
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), n));
    float z = dot(d, n);
    if (z <= 0.0) return 0.0;
    vec2 at = abs(vec2(dot(d, side), dot(d, cross(n, side)))) / z;
    vec2 e = 1.0 - smoothstep(size - blur, size + blur, at);
    vec2 thin = min(vec2(1.0), size / blur);
    return e.x * e.y * thin.x * thin.y;
  }
  vec3 studio(vec3 d, float rough) {
    float blur = 0.03 + rough * 0.85;
    vec3 c = mix(vec3(0.4, 0.19, 0.1), vec3(0.17, 0.145, 0.13), smoothstep(-0.5, 0.25, d.y));
    c += vec3(1.0, 0.94, 0.84) * 8.0 * panel(d, normalize(vec3(-0.7, 0.36, 0.6)), vec2(0.26, 0.42), blur);
    c += vec3(1.0, 0.88, 0.72) * 7.0 * panel(d, normalize(vec3(0.86, 0.2, 0.42)), vec2(0.075, 0.6), blur);
    c += vec3(1.0, 0.94, 0.85) * 4.0 * panel(d, normalize(vec3(-0.1, 0.12, 0.99)), vec2(0.045, 0.5), blur);
    return c * roomLight;
  }`;
const roomLight = { value: 1 };
const reflects = <M extends MeshStandardMaterial>(m: M): M => {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.roomLight = roomLight;
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `${ROOM}\nvoid main() {`)
      .replace(
        "#include <lights_fragment_maps>",
        /* glsl */ `#include <lights_fragment_maps>
        iblIrradiance += PI * mix(vec3(0.3, 0.19, 0.13), vec3(0.42, 0.38, 0.34), 0.5 + 0.5 * geometryNormal.y) * roomLight;
        radiance += studio(reflect(-geometryViewDir, geometryNormal), material.roughness);
        #ifdef USE_CLEARCOAT
          clearcoatRadiance += studio(reflect(-geometryViewDir, geometryClearcoatNormal), material.clearcoatRoughness);
        #endif`
      );
  };
  return m;
};

const plank = (w: number, h: number, r: number) => {
  const s = new Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
};

/**
 * The front of a card. It leaves a hole in the canvas, so the real cover on the page shows through, and lays only light and
 * shade over it: the lamp, the shadows of its neighbours, and a gleam when it turns.
 */
const makeFace = () =>
  new ShaderMaterial({
    lights: true,
    blending: NoBlending,
    defines: { CLIP: (CARD.h / 2 - 0.016).toFixed(4) },
    uniforms: UniformsUtils.merge([UniformsLib.lights, { lamp: { value: new Vector3() }, room: { value: 0.6 }, gleam: { value: 1 } }]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 vAt, vOut;
      varying vec2 vHere;
      void main() {
        vHere = position.xy;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vAt = world.xyz;
        vOut = normalize(mat3(modelMatrix) * normal);
        #if NUM_SPOT_LIGHT_COORDS > 0
          vSpotLightCoord[0] = spotLightMatrix[0] * world;
        #endif
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      uniform vec3 lamp;
      uniform float room, gleam;
      varying vec3 vAt, vOut;
      varying vec2 vHere;
      void main() {
        float open = 1.0;
        #if NUM_SPOT_LIGHT_COORDS > 0
          open = getShadow(spotShadowMap[0], spotLightShadows[0].shadowMapSize, spotLightShadows[0].shadowIntensity, spotLightShadows[0].shadowBias, spotLightShadows[0].shadowRadius, vSpotLightCoord[0]);
        #endif
        vec3 out_ = normalize(vOut);
        vec3 way = normalize(lamp - vAt);
        vec3 eye = normalize(cameraPosition - vAt);
        float faces = max(0.0, dot(out_, way));
        // In front it is as bright as it would be on the page. Everything else is darker than that.
        float near = smoothstep(0.1, 1.15, vAt.z);
        float lit = min(1.0, room * (0.55 + 0.45 * near) + open * faces * mix(0.35, 1.5, near) * (1.0 - room * 0.5));
        // The clip is too thin for the shadow map.
        vec2 off = abs(vHere - vec2(0.008, CLIP)) - vec2(0.078, 0.03);
        lit *= 1.0 - 0.42 * (1.0 - smoothstep(-0.006, 0.03, length(max(off, 0.0))));
        vec3 back = reflect(-eye, out_);
        float band = smoothstep(0.1, 0.34, back.x + back.y * 0.35) * (1.0 - smoothstep(0.42, 0.72, back.x + back.y * 0.35));
        float shine = gleam * band * 0.2 * (0.4 + 0.6 * open);
        float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 128.0;
        shine = max(0.0, shine + grain * step(0.002, shine));
        float dark = max(0.0, 1.0 - lit + grain * step(lit, 0.998));
        gl_FragColor = vec4(vec3(0.045, 0.036, 0.036) * dark * (1.0 - shine) + vec3(1.0, 0.95, 0.86) * shine, dark + shine - dark * shine);
      }`,
  });

export async function openStand({ holder, origin, colors, dark: night, onLost, onBack }: StandParts) {
  let dark = night;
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
  const camera = new PerspectiveCamera(40, 1, 0.4, 9);
  camera.position.set(0, EYE, AWAY);

  /* ---------- the stand ---------- */
  const scratches = worn([1, 1]);
  const brass = reflects(new MeshStandardMaterial({ color: "#ffd083", metalness: 1, roughness: 0.34, roughnessMap: scratches }));
  const enamel = reflects(new MeshPhysicalMaterial({ color: "#8a1a37", roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.1 }));
  const add = (geometry: BufferGeometry, material: Material, to: Scene | Group = scene) => {
    const m = new Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  };
  const turned = (points: [number, number][]) => new LatheGeometry(new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), false, "centripetal").getPoints(points.length * 7).map((p) => new Vector2(Math.max(0, p.x), p.y)), 72);

  const tall = TOP + 0.34;
  // Grooves along the post, so it can be seen to turn.
  const groove = new Shape();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2, r = 0.036 - 0.0046 * Math.abs(Math.sin(a * 6)) ** 6;
    if (i) groove.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else groove.moveTo(r, 0);
  }
  const post = add(new ExtrudeGeometry(groove, { depth: tall, bevelEnabled: false }).rotateX(-Math.PI / 2), brass);
  add(turned([[0.5, 0], [0.5, 0.014], [0.485, 0.034], [0.36, 0.052], [0.2, 0.078], [0.12, 0.116], [0.09, 0.15], [0.085, 0.158]]), enamel);
  add(turned([[0.505, 0.0], [0.514, 0.007], [0.506, 0.015], [0.49, 0.017]]), brass);
  add(turned([[0.088, 0.154], [0.096, 0.166], [0.088, 0.18], [0.056, 0.19], [0.05, 0.215], [0.06, 0.232], [0.044, 0.246]]), brass);
  add(turned([[0.036, tall - 0.03], [0.058, tall - 0.012], [0.05, tall + 0.01], [0.028, tall + 0.02], [0.03, tall + 0.036], [0.058, tall + 0.066], [0.062, tall + 0.094], [0.044, tall + 0.126], [0.012, tall + 0.145], [0, tall + 0.146]]), brass);

  let squeeze = 1;
  const railPoints = () => Array.from({ length: 75 }, (_, i) => {
    const p = spot((i / 74 - 0.5) * 2 * (REACH + 0.05), squeeze);
    return new Vector3(p.x, p.y, p.z);
  });
  const rail = add(new BufferGeometry(), brass);
  const ends = [add(new SphereGeometry(0.03, 24, 16), brass), add(new SphereGeometry(0.03, 24, 16), brass)];
  const bend = () => {
    const points = railPoints();
    rail.geometry.dispose();
    rail.geometry = new TubeGeometry(new CatmullRomCurve3(points), 220, 0.0125, 12);
    ends[0].position.copy(points[0]);
    ends[1].position.copy(points[points.length - 1]);
  };
  bend();

  /** An arm reaches from the post to the rail at every place a card can hang, with a clip at its end. */
  const armShape = new CylinderGeometry(0.0085, 0.0085, 1, 12).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const ring = turned([[0.034, -0.03], [0.05, -0.026], [0.05, 0.026], [0.034, 0.03]]);
  const jaw = new ExtrudeGeometry(plank(0.17, 0.056, 0.012), { depth: 0.012, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 });
  // Both plates are a little rounded, which is what makes them shine.
  const bent = jaw.getAttribute("normal"), where = jaw.getAttribute("position");
  for (let i = 0; i < bent.count; i++) if (bent.getZ(i) > 0.5) bent.setXYZ(i, where.getX(i) * 3, where.getY(i) * 24, 1);
  jaw.normalizeNormals();
  jaw.translate(0, -0.078, CARD.thick / 2 + 0.005);
  const behind = mergeGeometries([
    jaw.clone().translate(0, 0.078, 0).rotateY(Math.PI).translate(0, -0.078, 0),
    new TorusGeometry(0.026, 0.0065, 10, 28).toNonIndexed().translate(0, -0.016, 0),
    new CylinderGeometry(0.0115, 0.0115, 0.186, 14).rotateZ(Math.PI / 2).toNonIndexed().translate(0, -0.052, 0),
  ]);
  const arms = Array.from({ length: 9 }, () => {
    const all = new Group(), clip = new Group();
    const bar = add(armShape, brass, all);
    add(ring, brass, all);
    add(behind, brass, clip);
    // makeFace draws the shadow of the plate in front.
    add(jaw, brass, clip).castShadow = false;
    clip.rotation.order = "YXZ";
    scene.add(all, clip);
    return { all, clip, bar };
  });

  /* ---------- the cards ---------- */
  const face = makeFace();
  const front = new ShapeGeometry(plank(CARD.w, CARD.h, CARD.round), 8);
  const board = new ExtrudeGeometry(plank(CARD.w, CARD.h, CARD.round), { depth: CARD.thick - 0.008, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -CARD.thick / 2 + 0.0036);
  const cards = colors.map(({ field }) => {
    const hang = new Group();
    hang.rotation.order = "YXZ";
    const paint = reflects(new MeshStandardMaterial({ color: new Color(field).multiplyScalar(0.72), roughness: 0.62 }));
    const low = -CARD.drop - CARD.h / 2;
    add(board, paint, hang).position.y = low;
    const f = add(front, face, hang);
    f.position.set(0, low, CARD.thick / 2 + 0.0006);
    f.castShadow = false;
    scene.add(hang);
    return hang;
  });

  /* ---------- shadows on the room, which itself is on the page ---------- */
  const wallShade = new ShadowMaterial({ toneMapped: false });
  const floorShade = new ShadowMaterial({ toneMapped: false });
  const wall = new Mesh(new PlaneGeometry(14, 5).translate(0, 2.5, -WALL), wallShade);
  const floor = new Mesh(new PlaneGeometry(14, 5.4).rotateX(-Math.PI / 2).translate(0, 0, 2.7 - WALL), floorShade);
  wall.receiveShadow = floor.receiveShadow = true;
  const foot = new Mesh(new PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2).translate(0, 0.001, 0.02), new MeshBasicMaterial({ map: blot(), transparent: true, depthWrite: false, toneMapped: false }));
  scene.add(wall, floor, foot);

  const key = new SpotLight("#fff2de", 0, 0, 0.5, 1, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = NEAR;
  key.shadow.camera.far = FAR;
  key.shadow.bias = -0.00012;
  key.shadow.normalBias = 0.006;
  scene.add(key, key.target);
  /** The lamp leans towards the pointer. */
  const lean = { x: 0, y: 0 };
  const shine = () => {
    if (dark) {
      key.position.set(0.25 + lean.x * 0.9, 3.9 - lean.y * 0.3, 4.3);
      key.target.position.set(0, 0.8, 0.4);
      key.angle = 0.42;
      key.intensity = 62;
      key.color.set("#ffcf9a");
    } else {
      key.position.set(-1.7 + lean.x * 1.3, 3.9 - lean.y * 0.6, 6.2);
      key.target.position.set(0, 0.75, 0);
      key.angle = 0.36;
      key.intensity = 118;
      key.color.set("#fff0da");
    }
    key.shadow.radius = (dark ? 0.2 : 0.3) / (4 * Math.tan(key.angle));
    roomLight.value = dark ? 0.24 : 0.7;
    wallShade.color.set(dark ? "#06080c" : "#2a0d10");
    floorShade.color.set(dark ? "#0a0605" : "#260b08");
    wallShade.opacity = dark ? 0.62 : 0.36;
    floorShade.opacity = dark ? 0.72 : 0.42;
    face.uniforms.lamp.value.copy(key.position);
    face.uniforms.room.value = dark ? 0.16 : 0.62;
    face.uniforms.gleam.value = dark ? 0.7 : 1;
  };
  shine();

  let W = 1, H = 1, sharp = Math.min(2, window.devicePixelRatio || 1);
  const measure = () => {
    const s = holder.getBoundingClientRect(), o = origin.getBoundingClientRect();
    const unit = origin.offsetWidth || 100;
    W = Math.max(1, s.width);
    H = Math.max(1, s.height);
    const x = o.left - s.left, y = o.top - s.top, n = camera.near / AWAY / unit;
    renderer.setPixelRatio(sharp);
    renderer.setSize(W, H);
    camera.projectionMatrix.makePerspective(-x * n, (W - x) * n, y * n, (y - H) * n, camera.near, camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };

  const slow: number[] = [];
  let last = 0, lost = false, revived = false, gone = false;

  /** `at` is the number of the place in front, with a fraction while the stand turns. */
  const draw = (at: number, poses: Pose[]) => {
    if (gone || lost) return;
    // A slow graphics card gets fewer pixels instead of fewer frames.
    const now = performance.now(), took = now - last;
    last = now;
    if (took < 200) {
      slow.push(took);
      if (slow.length > 24) slow.shift();
      if (slow.length === 24 && sharp > 1 && [...slow].sort((p, q) => p - q)[12] > 25) {
        slow.length = 0;
        sharp = Math.max(1, sharp - 0.5);
        renderer.setPixelRatio(sharp);
      }
    } else slow.length = 0;

    post.rotation.y = -at * TURN;
    const first = Math.ceil(at - 4.5);
    arms.forEach((a, i) => {
      const d = first + i - at;
      const s = spot(d, squeeze);
      const on = Math.abs(d) < REACH;
      a.all.visible = a.clip.visible = on;
      if (!on) return;
      const reach = Math.hypot(s.x, s.z);
      a.all.position.y = s.y;
      a.all.rotation.y = Math.atan2(s.x, s.z);
      a.bar.scale.z = reach;
      let mine: Pose | undefined;
      for (const p of poses) if (p.size > 0.5 && Math.hypot(p.x - s.x, p.z - s.z) < 0.12) mine = p;
      a.clip.position.set(s.x, s.y, s.z);
      a.clip.rotation.set(mine?.swing ?? 0, s.yaw, mine?.roll ?? 0);
    });
    poses.forEach((p, i) => {
      const c = cards[i];
      c.visible = p.size > 0.01;
      if (!c.visible) return;
      c.position.set(p.x, p.y, p.z);
      c.rotation.set(p.swing, p.yaw, p.roll);
      c.scale.setScalar(p.size);
    });
    renderer.render(scene, camera);
  };

  const lose = (e: Event) => {
    e.preventDefault();
    lost = true;
    onLost();
  };
  const restore = () => {
    lost = false;
    revived = true;
    measure();
    onBack();
  };
  measure();
  try {
    // Not for ever: a driver that never says it is ready still draws.
    await Promise.race([renderer.compileAsync(scene, camera), new Promise((go) => setTimeout(go, 5000))]);
  } catch {
    // Compiled on the first frame then.
  }
  holder.replaceChildren(canvas);
  canvas.addEventListener("webglcontextlost", lose);
  canvas.addEventListener("webglcontextrestored", restore);

  return {
    draw,
    measure,
    light(night: boolean) {
      dark = night;
      shine();
    },
    aim(x: number, y: number) {
      if (x === lean.x && y === lean.y) return;
      lean.x = x;
      lean.y = y;
      shine();
    },
    /** Narrow screens have a narrower stand. */
    squeeze(much: number) {
      if (much === squeeze) return;
      squeeze = much;
      bend();
    },
    close() {
      gone = true;
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
      canvas.remove();
      // After a crash of the graphics driver three still holds names from before it. Losing the context frees everything anyway.
      if (revived) return renderer.forceContextLoss();
      const used = new Set<{ dispose: () => void }>();
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        used.add(o.geometry);
        const m = o.material as MeshStandardMaterial;
        used.add(m);
        if (m.map) used.add(m.map);
      });
      used.forEach((u) => u.dispose());
      scratches.dispose();
      key.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export type Stand = Awaited<ReturnType<typeof openStand>>;
