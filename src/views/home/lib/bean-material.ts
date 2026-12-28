import { type Data3DTexture, DoubleSide, MeshStandardMaterial } from "three";

import { BEAN_NOISE } from "./bean-noise";

const SURFACE = /* glsl */ `
varying vec3 vBean;
varying float vCrease;
varying mat3 vBeanTurn;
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

type Uniform = { value: number };

export type BeanLook = {
  /** Раскрытие по борозде. */
  split?: BeanSplit;
  /** Обжарка: 0 — сырое зелёное зерно, 1 — готовое; без неё — готовое. */
  roast?: Uniform;
  /** Помол: 0 — целое, 1 — рассыпалось. */
  grind?: Uniform;
};

/** Во сколько раз быстрее помола исчезает зерно: крошка ещё летит. */
export const CRUMBLE = 1.7;

// Цвет меняется пятнами, как в барабане: зелёный, золотой, корица, готовый.
const ROAST = /* glsl */ `
        {
          float heat = clamp(uRoast * 1.35 - 0.35 * roast, 0.0, 1.0);
          float tone = 0.75 + 0.4 * streak;
          vec3 raw = mix(vec3(0.12, 0.135, 0.062), vec3(0.2, 0.205, 0.105), roast) * tone;
          vec3 gold = mix(vec3(0.24, 0.135, 0.045), vec3(0.32, 0.19, 0.07), roast) * tone;
          vec3 cinnamon = mix(vec3(0.12, 0.05, 0.018), vec3(0.19, 0.085, 0.034), roast) * tone;
          vec3 stage = mix(raw, gold, smoothstep(0.0, 0.42, heat));
          stage = mix(stage, cinnamon, smoothstep(0.35, 0.72, heat));
          bean = mix(stage, bean, smoothstep(0.65, 1.0, heat));
        }`;

/**
 * Обжаренное зерно: матовая кожица с порами и редким масляным отблеском,
 * тёмная щель, светлая плёнка внутри. Рисунок берётся из объёмного шума
 * (bean-noise), поэтому нет ни швов, ни пластиковой гладкости.
 * По BeanLook зерно умеет раскрываться, обжариваться и рассыпаться.
 */
export function createBeanMaterial(
  noise: Data3DTexture,
  { split, roast, grind }: BeanLook = {},
) {
  const material = new MeshStandardMaterial({ roughness: 1, metalness: 0 });
  // Свой ключ — своя программа: обычные зёрна не платят за чужие умения.
  const key = `bean-${Boolean(split)}-${Boolean(roast)}-${Boolean(grind)}`;
  material.customProgramCacheKey = () => key;
  // Сквозь дыры рассыпающегося зерна видна его внутренняя сторона.
  if (grind) material.side = DoubleSide;
  if (split) {
    // Мягкий край щели: у вырезанных точек сглаживания холста нет.
    material.transparent = true;
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNoise = { value: noise };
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
      .replace(
        "#include <common>",
        `#include <common>\n${BEAN_NOISE}${SURFACE}`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        float roast = beanNoise(vBean * 2.6 + 7.0) * 0.65 + beanNoise(vBean * 9.0) * 0.35;
        float streak = beanNoise(vBean * vec3(7.0, 34.0, 34.0));
        vec3 bean = mix(vec3(0.052, 0.022, 0.0095), vec3(0.128, 0.056, 0.025), roast);
        bean *= 0.72 + 0.5 * streak;${roast ? ROAST : ""}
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
    if (roast) {
      shader.uniforms.uRoast = roast;
      shader.fragmentShader = `uniform float uRoast;\n${shader.fragmentShader}`;
    }
    if (grind) {
      shader.uniforms.uGrind = grind;
      shader.fragmentShader = `uniform float uGrind;\n${shader.fragmentShader}`
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          float crumb = grindAt(vBean) - uGrind * ${CRUMBLE};
          if (uGrind > 0.0 && crumb < 0.0) discard;`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          /* glsl */ `#include <roughnessmap_fragment>
          // Свежий излом светлее кожицы.
          if (uGrind > 0.0)
            diffuseColor.rgb = mix(vec3(0.16, 0.075, 0.032), diffuseColor.rgb, smoothstep(0.0, 0.045, crumb));`,
        );
    }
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
