import { Data3DTexture, LinearFilter, RepeatWrapping } from "three";

import { type Pause, sliced } from "./pace";

/** Сколько клеток шума до повтора и точек на клетку. */
const CELLS = 16;
const DETAIL = 4;
const SIZE = CELLS * DETAIL;
/** Наклон шума не больше 1.5 — в байт он ложится с этим запасом. */
const SLOPE = 1.5;

let data: Promise<Uint8Array<ArrayBuffer>> | undefined;

// Случайные числа в узлах решётки, между ними — плавный переход.
async function bake(pause: Pause) {
  const slice = sliced(pause);
  let state = 97;
  const lattice = Float32Array.from({ length: CELLS ** 3 }, () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  });
  const at = (x: number, y: number, z: number) =>
    lattice[(x % CELLS) + (y % CELLS) * CELLS + (z % CELLS) * CELLS * CELLS];
  const pixels = new Uint8Array(SIZE ** 3 * 4);
  const slope = (value: number) => ((value / SLOPE) * 0.5 + 0.5) * 255;
  let offset = 0;
  // Точек 262 тысячи: без массивов внутри и с паузами, чтобы страница жила.
  const smooth = (f: number) => f * f * (3 - 2 * f);
  for (let k = 0; k < SIZE; k += 1)
    for (let j = 0; j < SIZE; j += 1) {
      if (slice.due()) await slice.rest();
      for (let i = 0; i < SIZE; i += 1) {
        const x = Math.floor(i / DETAIL);
        const y = Math.floor(j / DETAIL);
        const z = Math.floor(k / DETAIL);
        const fx = (i % DETAIL) / DETAIL;
        const fy = (j % DETAIL) / DETAIL;
        const fz = (k % DETAIL) / DETAIL;
        const ux = smooth(fx);
        const uy = smooth(fy);
        const uz = smooth(fz);
        const a = at(x, y, z);
        const b = at(x + 1, y, z);
        const c = at(x, y + 1, z);
        const d = at(x + 1, y + 1, z);
        const e = at(x, y, z + 1);
        const g = at(x + 1, y, z + 1);
        const h = at(x, y + 1, z + 1);
        const l = at(x + 1, y + 1, z + 1);
        const xy = a - b - c + d;
        const yz = a - c - e + h;
        const zx = a - b - e + g;
        const xyz = -a + b + c - d + e - g - h + l;
        const dx = b - a + xy * uy + zx * uz + xyz * uy * uz;
        const dy = c - a + yz * uz + xy * ux + xyz * uz * ux;
        const dz = e - a + zx * ux + yz * uy + xyz * ux * uy;
        const value =
          a +
          (b - a) * ux +
          (c - a) * uy +
          (e - a) * uz +
          xy * ux * uy +
          yz * uy * uz +
          zx * uz * ux +
          xyz * ux * uy * uz;
        pixels[offset] = slope(6 * fx * (1 - fx) * dx);
        pixels[offset + 1] = slope(6 * fy * (1 - fy) * dy);
        pixels[offset + 2] = slope(6 * fz * (1 - fz) * dz);
        pixels[offset + 3] = value * 255;
        offset += 4;
      }
    }
  return pixels;
}

/**
 * Шум для кожицы зёрен, посчитанный один раз: в rgb — наклон, в a — значение.
 * Считать его в шейдере на каждый пиксель встроенной видеокарте не по силам.
 */
export async function createBeanNoise(pause: Pause) {
  data ??= bake(pause);
  const texture = new Data3DTexture(await data, SIZE, SIZE, SIZE);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.wrapR = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/** Чтение шума и порядок, в котором зерно рассыпается: общие с помолом. */
export const BEAN_NOISE = /* glsl */ `
uniform highp sampler3D uNoise;
vec4 noiseAt(vec3 p) {
  // Полточки сдвига: узлы решётки попадают в центры точек текстуры.
  return textureLod(uNoise, p / ${CELLS}.0 + ${0.5 / SIZE}, 0.0);
}
float beanNoise(vec3 p) {
  return noiseAt(p).a;
}
vec3 beanSlope(vec3 p) {
  return (noiseAt(p).rgb * 2.0 - 1.0) * ${SLOPE};
}
// Когда крошится эта точка зерна: 0 — сразу, 1 — последней.
float grindAt(vec3 p) {
  return (0.5 - p.x * 0.5) * 0.6 + beanNoise(p * 4.0 + 3.0) * 0.4;
}
`;
