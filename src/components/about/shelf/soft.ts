import { ShaderChunk, ShaderMaterial, UniformsLib, UniformsUtils, Vector3 } from "three";

/** Both lamps' shadow cameras share these, because the shader needs them to turn depth back into distance. */
export const NEAR = 0.3;
export const FAR = 34;

/**
 * Shadows that are sharp where a thing touches and soft further away, as from a real lamp.
 * A light's shadow.radius is the size of its bulb here. Three's own filter stays if its code ever changes.
 * textureLod, because with texture some graphics drivers write the loops out in full and take seconds over it.
 */
const SOFT = /* glsl */ `
#if defined( SHADOWMAP_TYPE_PCF )
  if (shadowIntensity <= 0.0) return 1.0;
  float here = ${(NEAR * FAR).toFixed(4)} / (${FAR.toFixed(1)} - shadowCoord.z * ${(FAR - NEAR).toFixed(4)});
  float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float wide = shadowRadius * 1.5 / (here * max(here - 1.5, 0.4));
  float sum = 0.0, found = 0.0;
  for (int i = 0; i < 20; i++) {
    float a = float(i) * 2.3999632 + turn;
    vec2 at = shadowCoord.xy + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 20.0) * wide;
    float d = unpackRGBAToDepth(textureLod(shadowMap, at, 0.0));
    if (d < shadowCoord.z) { sum += ${(NEAR * FAR).toFixed(4)} / (${FAR.toFixed(1)} - d * ${(FAR - NEAR).toFixed(4)}); found += 1.0; }
  }
  if (found > 0.0) {
    float block = sum / found;
    float r = max(shadowRadius * (here - block) / (here * block), 1.1 / shadowMapSize.x);
    shadow = 0.0;
    for (int i = 0; i < 28; i++) {
      float a = float(i) * 2.3999632 + turn;
      shadow += step(shadowCoord.z, unpackRGBAToDepth(textureLod(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 28.0) * r, 0.0)));
    }
    shadow /= 28.0;
  }
`;
let patched = false;
export function softenShadows() {
  if (patched) return;
  patched = true;
  const code = ShaderChunk.shadowmap_pars_fragment;
  const from = code.indexOf("#if defined( SHADOWMAP_TYPE_PCF )");
  const to = code.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )");
  if (from > 0 && to > from) ShaderChunk.shadowmap_pars_fragment = code.slice(0, from) + SOFT.trimStart() + code.slice(to);
}

/**
 * The page's own plaster shows through the canvas. This plane adds only what the things do to it:
 * their shadows from the two lights, and the patch of light that the desk lamp throws.
 */
export function makeWallMaterial() {
  return new ShaderMaterial({
    lights: true,
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.lights,
      {
        shade: { value: new Vector3(0.17, 0.075, 0.075) },
        much: { value: 0.4 },
        aim: { value: new Vector3() },
        reach: { value: 12 },
        lampAt: { value: new Vector3() },
        lampWay: { value: new Vector3(0, -1, 0) },
        lampGlow: { value: 0 },
      },
    ]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 vAt;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vAt = world.xyz;
        #if NUM_SPOT_LIGHT_COORDS > 1
          vSpotLightCoord[0] = spotLightMatrix[0] * world;
          vSpotLightCoord[1] = spotLightMatrix[1] * world;
        #endif
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      uniform vec3 shade, aim, lampAt, lampWay;
      uniform float much, reach, lampGlow;
      varying vec3 vAt;
      void main() {
        float day = 1.0, lamp = 1.0;
        #if NUM_SPOT_LIGHT_COORDS > 1
          day = getShadow(spotShadowMap[0], spotLightShadows[0].shadowMapSize, spotLightShadows[0].shadowIntensity, spotLightShadows[0].shadowBias, spotLightShadows[0].shadowRadius, vSpotLightCoord[0]);
          lamp = getShadow(spotShadowMap[1], spotLightShadows[1].shadowMapSize, spotLightShadows[1].shadowIntensity, spotLightShadows[1].shadowBias, spotLightShadows[1].shadowRadius, vSpotLightCoord[1]);
        #endif
        float far = length(vAt.xy - aim.xy) / reach;
        float dark = (1.0 - day) * much / (1.0 + far * far);
        // Light from the room fills in what the shelf shades, more the further down.
        dark *= 0.16 + 0.84 * smoothstep(-1.75, -0.62, vAt.y);

        vec3 way = vAt - lampAt;
        float d = length(way);
        way /= d;
        float cone = smoothstep(0.36, 0.86, dot(way, lampWay));
        float glow = lampGlow * cone * max(0.0, -way.z) / (0.35 + d * d) * lamp;
        glow = 1.0 - exp(-glow);
        vec3 warm = mix(vec3(0.62, 0.27, 0.13), vec3(1.0, 0.72, 0.42), glow);
        float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
        dark *= 1.0 - glow;
        float a = 1.0 - (1.0 - dark) * (1.0 - glow);
        vec3 c = shade * dark + warm * glow;
        gl_FragColor = vec4(c + grain * 0.008 * step(0.003, a), a);
      }`,
  });
}
