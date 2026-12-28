import { MeshStandardMaterial } from "three";

const NOISE = /* glsl */ `
varying vec3 vBean;
varying float vCrease;
varying mat3 vBeanTurn;

float beanHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float beanNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(beanHash(i), beanHash(i + vec3(1, 0, 0)), f.x),
        mix(beanHash(i + vec3(0, 1, 0)), beanHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(beanHash(i + vec3(0, 0, 1)), beanHash(i + vec3(1, 0, 1)), f.x),
        mix(beanHash(i + vec3(0, 1, 1)), beanHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
// Тот же шум сразу с наклоном (xyz — производная): один расчёт вместо четырёх.
vec3 beanSlope(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  vec3 du = 6.0 * f * (1.0 - f);
  float a = beanHash(i);
  float b = beanHash(i + vec3(1, 0, 0));
  float c = beanHash(i + vec3(0, 1, 0));
  float d = beanHash(i + vec3(1, 1, 0));
  float e = beanHash(i + vec3(0, 0, 1));
  float g = beanHash(i + vec3(1, 0, 1));
  float h = beanHash(i + vec3(0, 1, 1));
  float j = beanHash(i + vec3(1, 1, 1));
  float k4 = a - b - c + d;
  float k5 = a - c - e + h;
  float k6 = a - b - e + g;
  float k7 = -a + b + c - d + e - g - h + j;
  return du * vec3(
    b - a + k4 * u.y + k6 * u.z + k7 * u.y * u.z,
    c - a + k5 * u.z + k4 * u.x + k7 * u.z * u.x,
    e - a + k6 * u.x + k5 * u.y + k7 * u.x * u.y);
}
// Повёрнутые оси: решётка шума не совпадает с зерном и не видна сеткой.
const mat3 SKEW = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
// Наклон кожицы: морщинки вдоль зерна, мелкая шагрень, поры. Деталь мельче
// пикселя гасим, иначе мелкие зёрна рябят. (v * M — это M, повёрнутая обратно.)
vec3 beanRelief(vec3 p, float texel) {
  vec3 stretch = vec3(5.0, 17.0, 17.0);
  vec3 slope = vec3(0.0);
  if (texel < 0.025)
    slope += beanSlope(p * stretch + 3.0) * stretch
      * 0.0085 * (1.0 - smoothstep(0.01, 0.025, texel));
  if (texel < 0.022)
    slope += (beanSlope(SKEW * p * 34.0) * SKEW) * 34.0
      * 0.0028 * (1.0 - smoothstep(0.008, 0.022, texel));
  if (texel < 0.008)
    slope += (beanSlope(SKEW * p * 88.0 + 5.0) * SKEW) * 88.0
      * 0.0016 * (1.0 - smoothstep(0.003, 0.008, texel));
  return slope;
}
`;

// Раскрытие зерна: половины расходятся от борозды, а растянутая между ними
// кожица вырезается — сквозь дыру видна следующая секция.
const SPLIT_VERTEX = /* glsl */ `
attribute float gap;
uniform float uOpen;
varying float vGap;
`;
const SPLIT_FRAGMENT = /* glsl */ `
uniform float uOpen;
uniform float uGlow;
uniform float uSpread;
varying float vGap;
`;

/** Половины разошлись на open, свет из щели — glow, его ширина — spread. */
export type BeanSplit = Record<"open" | "glow" | "spread", { value: number }>;

/**
 * Обжаренное зерно: матовая кожица с порами и редким масляным отблеском,
 * тёмная щель, светлая плёнка внутри. Всё считается в шейдере по форме,
 * поэтому нет ни текстур, ни швов, ни пластиковой гладкости.
 * С параметром split зерно умеет раскрываться по борозде.
 */
export function createBeanMaterial(split?: BeanSplit) {
  const material = new MeshStandardMaterial({ roughness: 1, metalness: 0 });
  // Свой ключ — своя программа: обычные зёрна не платят за раскрытие.
  if (split) {
    material.customProgramCacheKey = () => "bean-split";
    // Мягкий край щели: у вырезанных точек сглаживания холста нет.
    material.transparent = true;
  }
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float crease;\nvarying vec3 vBean;\nvarying float vCrease;\nvarying mat3 vBeanTurn;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvBean = position;\nvCrease = crease;\nmat3 turn = mat3(modelViewMatrix);\n#ifdef USE_INSTANCING\nturn = turn * mat3(instanceMatrix);\n#endif\nvBeanTurn = mat3(normalize(turn[0]), normalize(turn[1]), normalize(turn[2]));",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        float roast = beanNoise(vBean * 2.6 + 7.0) * 0.65 + beanNoise(vBean * 9.0) * 0.35;
        float streak = beanNoise(vBean * vec3(7.0, 34.0, 34.0));
        vec3 bean = mix(vec3(0.052, 0.022, 0.0095), vec3(0.128, 0.056, 0.025), roast);
        bean *= 0.72 + 0.5 * streak;
        // Края у щели темнее, на дне — клочки светлой плёнки.
        bean *= 1.0 - 0.78 * smoothstep(0.12, 0.62, vCrease);
        float husk = smoothstep(0.55, 0.85, vCrease)
          * smoothstep(0.34, 0.6, beanNoise(vBean * vec3(9.0, 30.0, 30.0) + 11.0));
        bean = mix(bean, vec3(0.5, 0.31, 0.16), husk * 0.75);
        diffuseColor.rgb = bean;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `float roughnessFactor = mix(0.33, 0.56, beanNoise(vBean * 5.0 + 2.0))
          + 0.12 * beanNoise(vBean * 60.0) + 0.3 * smoothstep(0.1, 0.6, vCrease);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        {
          vec3 slope = vBeanTurn * beanRelief(vBean, length(fwidth(vBean)));
          normal = normalize(normal - 1.5 * (slope - dot(slope, normal) * normal));
        }`,
      );
    if (!split) return;
    shader.uniforms.uOpen = split.open;
    shader.uniforms.uGlow = split.glow;
    shader.uniforms.uSpread = split.spread;
    shader.vertexShader = (SPLIT_VERTEX + shader.vertexShader).replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvGap = gap;\ntransformed.z += tanh(gap / 0.02) * uOpen;",
    );
    shader.fragmentShader = (SPLIT_FRAGMENT + shader.fragmentShader)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        if (uOpen > 0.0) {
          float edge = abs(vGap) - min(0.014, uOpen);
          if (edge < 0.0) discard;
          diffuseColor.a = smoothstep(0.0, 2.0 * fwidth(vGap), edge);
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.46, 0.17) * uGlow * exp(-abs(vGap) / uSpread);",
      );
  };
  return material;
}
