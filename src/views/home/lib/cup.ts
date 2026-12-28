import {
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  type Data3DTexture,
  DoubleSide,
  Group,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SplineCurve,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";

import { BEAN_NOISE } from "./bean-noise";

const { clamp, lerp, smoothstep } = MathUtils;

const curve = (points: readonly (readonly [number, number])[]) =>
  new SplineCurve(points.map(([x, y]) => new Vector2(x, y)));

// Внутренняя стенка чашки: радиус и высота. По ней же растёт гладь кофе.
const INSIDE = [
  [0.45, 0.13],
  [0.72, 0.25],
  [0.87, 0.57],
  [0.94, 1],
  [0.975, 1.3],
] as const;
const OUTSIDE = [
  [0.001, 0.04],
  [0.5, 0.04],
  [0.56, 0],
  [0.62, 0.04],
  [0.8, 0.22],
  [0.94, 0.57],
  [1, 1],
  [1.03, 1.3],
  [1.005, 1.34],
] as const;
const SAUCER = [
  [0.001, 0],
  [0.6, 0],
  [0.75, 0.02],
  [1.25, 0.1],
  [1.62, 0.22],
  [1.65, 0.25],
  [1.6, 0.262],
  [1.2, 0.15],
  [0.7, 0.07],
  [0.001, 0.06],
] as const;
/** Чашка стоит на блюдце. */
const STAND = 0.06;
const EMPTY = 0.16;
const FULL = 1.12;

/** Радиус чашки внутри на высоте y. */
function radiusAt(y: number) {
  const next = INSIDE.findIndex(([, height]) => height >= y);
  if (next <= 0) return INSIDE[0][0];
  const [r1, y1] = INSIDE[next - 1];
  const [r2, y2] = INSIDE[next];
  return lerp(r1, r2, (y - y1) / (y2 - y1));
}

type CupState = {
  /** Насколько полна чашка: 0…1. */
  fill: number;
  /** Насколько струя дошла до чашки: 0…1. */
  reach: number;
  /** Толщина струи: 0 — кофе больше не льётся. */
  flow: number;
  time: number;
  /** Откуда льётся струя, в высотах чашки. */
  top: number;
};

/**
 * Чашка, в которую льётся кофе. Формы простые и собраны кодом, глина и пенка
 * — в шейдере: файлов модели и текстур нет.
 */
export function createCup(noise: Data3DTexture) {
  const group = new Group();
  const uniforms = {
    uNoise: { value: noise },
    uFill: { value: 0 },
    uFlow: { value: 0 },
    uTime: { value: 0 },
  };

  // Светлая глина с крапинками: чашка из мастерской, а не из каталога.
  const clay = new MeshStandardMaterial({
    color: 0xc4b39a,
    roughness: 0.42,
    side: DoubleSide,
  });
  clay.customProgramCacheKey = () => "cup-clay";
  clay.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vClay;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvClay = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vClay;\n${BEAN_NOISE}`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        diffuseColor.rgb *= 0.86 + 0.24 * beanNoise(vClay * vec3(2.0, 9.0, 2.0));
        float speck = smoothstep(0.78, 0.88, beanNoise(vClay * 43.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.08, 0.04), speck * 0.6);`,
      );
  };

  const wall = new LatheGeometry(
    [
      ...curve(OUTSIDE).getPoints(60),
      ...curve([...INSIDE].reverse()).getPoints(40),
      new Vector2(0.001, 0.11),
    ],
    96,
  );
  const saucerShape = new LatheGeometry(curve(SAUCER).getPoints(60), 96);
  const handleShape = new TubeGeometry(
    new CatmullRomCurve3(
      [
        [0.97, 1.1],
        [1.3, 1.16],
        [1.53, 0.92],
        [1.42, 0.55],
        [0.88, 0.36],
      ].map(([x, y]) => new Vector3(x, y, 0)),
    ),
    48,
    0.075,
    16,
  );
  const body = new Group();
  body.position.y = STAND;
  // Ручка — вправо и к зрителю: чашку удобно взять.
  body.rotation.y = -0.55;
  const handle = new Mesh(handleShape, clay);
  handle.scale.z = 1.5;
  const saucer = new Mesh(saucerShape, clay);
  body.add(new Mesh(wall, clay), handle);
  group.add(body, saucer);
  for (const mesh of [...body.children, saucer]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  // Гладь кофе: тёмная в середине, к краю золотистая пенка, от струи — круги.
  const surfaceShape = new CircleGeometry(1, 72);
  surfaceShape.rotateX(-Math.PI / 2);
  const coffee = new MeshStandardMaterial({ roughness: 0.16 });
  coffee.customProgramCacheKey = () => "cup-coffee";
  coffee.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vPool;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvPool = position.xz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec2 vPool;\nuniform float uFlow;\nuniform float uTime;\n${BEAN_NOISE}`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        float middle = length(vPool);
        float swirl = beanNoise(vec3(vPool * 3.2 + uTime * 0.05, uTime * 0.12));
        float fine = beanNoise(vec3(vPool * 15.0, uTime * 0.2));
        float foam = smoothstep(0.42, 0.98, middle + (swirl - 0.5) * 0.65 + (fine - 0.5) * 0.12);
        diffuseColor.rgb = mix(vec3(0.035, 0.013, 0.005), vec3(0.36, 0.17, 0.062), foam * (0.75 + 0.35 * fine));`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        float wave = sin(middle * 42.0 - uTime * 9.0) * exp(-middle * 4.5) * uFlow * 0.22;
        normal = normalize(normal + (viewMatrix * vec4(vPool.x, 0.0, vPool.y, 0.0)).xyz / max(middle, 0.02) * wave);`,
      );
  };
  const surface = new Mesh(surfaceShape, coffee);
  surface.receiveShadow = true;
  body.add(surface);

  // Струя из воронки.
  const streamShape = new CylinderGeometry(0.05, 0.034, 1, 20, 24, true);
  streamShape.translate(0, 0.5, 0);
  const stream = new MeshStandardMaterial({
    color: 0x4d3019,
    roughness: 0.14,
  });
  stream.customProgramCacheKey = () => "cup-stream";
  stream.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        float height = (modelMatrix * vec4(position, 1.0)).y / length(modelMatrix[0].xyz);
        transformed.xz *= 1.0 + 0.16 * sin(height * 9.0 + uTime * 11.0);`,
      );
  };
  const jet = new Mesh(streamShape, stream);
  group.add(jet);

  // Пар — один прозрачный лист с плывущим шумом.
  const steamShape = new PlaneGeometry(1.9, 2.6);
  const steam = new MeshBasicMaterial({
    color: 0xffe6c8,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  steam.customProgramCacheKey = () => "cup-steam";
  steam.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vSteam;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvSteam = uv;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec2 vSteam;\nuniform float uTime;\nuniform float uFill;\n${BEAN_NOISE}`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec2 at = vec2(vSteam.x - 0.5, vSteam.y);
        at.x += (beanNoise(vec3(0.3, at.y * 2.2 - uTime * 0.28, uTime * 0.08)) - 0.5) * 0.42 * at.y;
        float veil = beanNoise(vec3(at.x * 7.0, at.y * 2.6 - uTime * 0.38, uTime * 0.1));
        float wisp = smoothstep(0.42, 0.85, veil);
        float shape = smoothstep(0.34, 0.05, abs(at.x)) * smoothstep(0.0, 0.2, at.y) * smoothstep(1.0, 0.35, at.y);
        diffuseColor.a = wisp * shape * 0.2 * smoothstep(0.35, 1.0, uFill);`,
      );
  };
  const vapour = new Mesh(steamShape, steam);
  vapour.position.y = STAND + FULL + 1.25;
  vapour.renderOrder = 2;
  group.add(vapour);

  return {
    group,
    disposables: [
      ...[wall, saucerShape, handleShape, surfaceShape, streamShape],
      ...[steamShape, clay, coffee, stream, steam],
    ],
    update({ fill, reach, flow, time, top }: CupState) {
      uniforms.uFill.value = fill;
      uniforms.uFlow.value = reach >= 1 ? flow : 0;
      uniforms.uTime.value = time;

      const level = lerp(EMPTY, FULL, fill);
      const radius = radiusAt(level) + 0.012;
      surface.visible = fill > 0;
      surface.position.y = level;
      surface.scale.set(radius, 1, radius);

      const bottom = lerp(top, STAND + level, clamp(reach, 0, 1));
      jet.visible = reach > 0 && flow > 0.01;
      jet.position.y = bottom;
      jet.scale.set(flow, Math.max(0.001, top - bottom), flow);
      vapour.visible = smoothstep(fill, 0.35, 1) > 0;
    },
  };
}
