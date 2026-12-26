import {
  Camera, Color, DoubleSide, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget,
  type Scene, type WebGLRenderer,
} from "three";

const flat = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;
const smear = /* glsl */ `
  uniform sampler2D map; uniform vec2 step; varying vec2 vUv;
  void main() {
    float sum = 0.0, all = 0.0;
    for (int i = -8; i <= 8; i++) {
      float w = exp(-float(i * i) / 24.0);
      sum += texture2D(map, vUv + step * float(i)).r * w;
      all += w;
    }
    gl_FragColor = vec4(vec3(sum / all), 1.0);
  }`;

/**
 * The shadow of everything in front of a flat wall at z = 0. What the lamp sees is pressed flat onto the wall and blurred.
 * A shadow map does the same job, but either with a grain or with specks, and this wall has neither.
 */
export function makeShadow(renderer: WebGLRenderer, scene: Scene) {
  const targets = [new WebGLRenderTarget(4, 4, { depthBuffer: false }), new WebGLRenderTarget(4, 4, { depthBuffer: false })];
  const black = new MeshBasicMaterial({ color: "#fff", side: DoubleSide, depthTest: false, depthWrite: false, toneMapped: false });
  const blur = new ShaderMaterial({ vertexShader: flat, fragmentShader: smear, depthTest: false, depthWrite: false, uniforms: { map: { value: null }, step: { value: new Vector2() } } });
  const sheet = new Mesh(new PlaneGeometry(1, 1), blur);
  sheet.frustumCulled = false;
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true,
    uniforms: { map: { value: targets[0].texture }, colour: { value: new Color() }, much: { value: 0.3 }, lamp: { value: new Vector3() }, reach: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv, vAt; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`,
    // Where the lamp hardly reaches there is little to take away.
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform vec3 colour, lamp; uniform float much, reach; varying vec2 vUv, vAt;
      void main() {
        float near = reach > 0.0 ? 1.0 - 0.62 * smoothstep(reach * 0.45, reach, distance(vAt, lamp.xy)) : 1.0;
        float a = texture2D(map, vUv).r * much * near;
        gl_FragColor = vec4(colour * a, a);
      }`,
  });
  const wall = new Mesh(new PlaneGeometry(1, 1), material);
  scene.add(wall);

  const view = new Camera();
  const page = new Matrix4(), press = new Matrix4();
  const keep = new Color();
  let soft = 4;

  return {
    wall,
    material,
    size(W: number, H: number, unit: number) {
      wall.scale.set(W, H, 1);
      wall.position.set(W / 2, -H / 2, 0);
      // Half the pixels are plenty for something this soft.
      targets.forEach((t) => t.setSize(Math.ceil((W * unit) / 2), Math.ceil((H * unit) / 2)));
      page.makeOrthographic(0, W, 0, -H, -1, 1);
    },
    /** How far the edges run out, in pixels of the page. */
    soften: (px: number) => void (soft = px / 2),
    draw(from: Vector3) {
      const { x, y, z } = from;
      material.uniforms.lamp.value.copy(from);
      press.set(z, 0, -x, 0, 0, z, -y, 0, 0, 0, 0, 0, 0, 0, -1, z);
      view.projectionMatrix.multiplyMatrices(page, press);
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(keep);
      wall.visible = false;
      scene.overrideMaterial = black;
      renderer.setClearColor(0x000000, 1);
      renderer.setRenderTarget(targets[0]);
      renderer.render(scene, view);
      scene.overrideMaterial = null;
      const { width, height } = targets[0];
      for (const [i, sx, sy] of [[0, 1, 0], [1, 0, 1]]) {
        blur.uniforms.map.value = targets[i].texture;
        blur.uniforms.step.value.set((sx * soft) / 5 / width, (sy * soft) / 5 / height);
        renderer.setRenderTarget(targets[1 - i]);
        renderer.render(sheet, view);
      }
      renderer.setRenderTarget(null);
      renderer.setClearColor(keep, alpha);
      wall.visible = true;
    },
    dispose() {
      targets.forEach((t) => t.dispose());
      for (const d of [black, blur, sheet.geometry, wall.geometry, material]) d.dispose();
    },
  };
}
