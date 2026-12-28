import {
  type Data3DTexture,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
} from "three";

import { CRUMBLE } from "./bean-material";
import { BEAN_NOISE } from "./bean-noise";

type GroundsOptions = {
  /** Поверхность зерна, из которой вылетает крошка. */
  source: ArrayLike<number>;
  count: number;
  /** Телефон: крошка попроще и без воронки — разлетелась и растаяла. */
  light: boolean;
  random: () => number;
  grind: { value: number };
  noise: Data3DTexture;
  /** Высота падения струи. */
  fall: number;
};

const VERTEX = /* glsl */ `
attribute vec3 aStart;
attribute vec4 aSeed;
uniform float uGrind;
uniform float uTime;
uniform mat4 uBean;
uniform float uSize;
uniform float uFall;
uniform float uDrain;
${BEAN_NOISE}
mat3 spin(vec3 angle) {
  vec3 s = sin(angle);
  vec3 c = cos(angle);
  return mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y)
    * mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x)
    * mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0);
}
// Жернова: крошка кружит воронкой к центру и струёй уходит вниз.
vec4 millAt(vec3 center) {
  float path = fract(aSeed.z + uTime * 0.075);
  float ring = min(path / 0.55, 1.0);
  float fall = max(path - 0.55, 0.0) / 0.45;
  float angle = aSeed.x * 6.2832 + uTime * 0.9 + ring * ring * 7.0;
  float radius = mix(0.05, 0.82, pow(1.0 - ring, 1.25)) * (0.45 + 0.55 * aSeed.y);
  vec3 place = vec3(cos(angle) * radius, 0.55 - 1.05 * ring + (aSeed.w - 0.5) * 0.12, sin(angle) * radius);
  place.y -= fall * (0.6 + (uFall - 0.6) * fall);
  // Появляется крошка из точки, а пропадает уже в фильтре: круг незаметен.
  float size = smoothstep(0.0, 0.08, path) * smoothstep(1.0, 0.985, path)
    * step(uDrain, aSeed.w);
  return vec4(center + place * uSize, size);
}
`;

const place = (light: boolean) => /* glsl */ `
float age = clamp((uGrind * ${CRUMBLE} - grindAt(aStart)) / 0.7, 0.0, 1.0);
vec3 center = uBean[3].xyz;
vec3 from = (uBean * vec4(aStart, 1.0)).xyz;
vec3 away = normalize(from - center + (aSeed.xyz - 0.5) * 0.9);
vec3 burst = from + away * (1.0 - pow(1.0 - age, 3.0)) * (0.25 + 0.7 * aSeed.y) * uSize;
burst.y -= age * age * 0.5;
${
  light
    ? /* glsl */ `// Повисает облаком, а потом тает: у каждой крошки своя очередь.
burst += away * uDrain * 0.6 * uSize;
burst.y += sin(uTime * 0.5 + aSeed.x * 6.2832) * 0.05 - uDrain * uDrain * 0.7;
vec4 mill = vec4(burst, 1.0 - smoothstep(aSeed.w * 0.55, aSeed.w * 0.55 + 0.45, uDrain));
float settled = age;`
    : /* glsl */ `vec4 mill = millAt(center);
float settled = smoothstep(0.3, 1.0, age);`
}
float grain = (0.008 + 0.021 * aSeed.w * aSeed.w) * uSize
  * smoothstep(0.0, 0.04, age) * mix(1.0, mill.w, settled);
vec3 transformed = spin(aSeed.xyz * 6.2832 + uTime * (0.4 + aSeed.w)) * position * grain
  + mix(burst, mill.xyz, settled);
`;

/**
 * Молотый кофе: крошка вылетает из тех мест зерна, где оно уже рассыпалось,
 * закручивается воронкой и сыплется вниз (на телефоне — тает). Всё движение — в шейдере, на
 * процессоре ни одной крошки не считаем.
 */
export function createGrounds({
  source,
  count,
  light,
  random,
  grind,
  noise,
  fall,
}: GroundsOptions) {
  const chip = light
    ? new OctahedronGeometry(1, 0)
    : new IcosahedronGeometry(1, 0);
  const position = chip.getAttribute("position");
  // Осколок, а не шарик: вершины сдвинуты, одинаковые — одинаково.
  for (let index = 0; index < position.count; index += 1) {
    const [x, y, z] = [
      position.getX(index),
      position.getY(index),
      position.getZ(index),
    ];
    const bump = 1 + 0.35 * Math.sin(x * 5.1 + y * 7.7 + z * 3.3);
    position.setXYZ(index, x * bump, y * bump * 0.7, z * bump);
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", chip.getAttribute("normal"));
  geometry.instanceCount = count;

  const start = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const vertices = source.length / 3;
  for (let index = 0; index < count; index += 1) {
    const from = Math.floor(random() * vertices) * 3;
    // Не только с кожицы, но и из толщи зерна.
    const depth = Math.cbrt(0.25 + 0.75 * random());
    for (let axis = 0; axis < 3; axis += 1)
      start[index * 3 + axis] = source[from + axis] * depth;
    for (let part = 0; part < 4; part += 1) seed[index * 4 + part] = random();
  }
  geometry.setAttribute("aStart", new InstancedBufferAttribute(start, 3));
  geometry.setAttribute("aSeed", new InstancedBufferAttribute(seed, 4));

  const uniforms = {
    uGrind: grind,
    uNoise: { value: noise },
    uTime: { value: 0 },
    uBean: { value: new Matrix4() },
    uSize: { value: 1 },
    uFall: { value: fall },
    uDrain: { value: 0 },
  };
  const material = new MeshStandardMaterial({
    roughness: 0.85,
    flatShading: true,
  });
  material.customProgramCacheKey = () => `bean-grounds-${light}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying float vShade;\n${VERTEX}`,
      )
      .replace("#include <begin_vertex>", `${place(light)}\nvShade = aSeed.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShade;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(0.05, 0.021, 0.009), vec3(0.2, 0.095, 0.042), vShade * vShade);",
      );
  };

  const mesh = new Mesh(geometry, material);
  // Крошка разлетается по всему кадру — границы исходной формы не годятся.
  mesh.frustumCulled = false;
  return { mesh, uniforms, disposables: [chip, geometry, material] };
}
