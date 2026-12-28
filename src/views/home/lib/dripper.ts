import {
  CatmullRomCurve3,
  CircleGeometry,
  type Data3DTexture,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";

import { BEAN_NOISE } from "./bean-noise";

const lathe = (points: readonly (readonly [number, number])[]) =>
  new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    72,
  );

/** Высота, на которой в фильтре лежит помол, — сюда падает струя. */
export const DRIPPER_BED = 0.8;

/**
 * Воронка с бумажным фильтром: сверху сыплется помол, снизу течёт кофе.
 * Без неё одна струя превращалась бы в другую прямо в воздухе.
 */
export function createDripper(noise: Data3DTexture) {
  const group = new Group();
  const copper = new MeshStandardMaterial({
    color: 0xb07a52,
    metalness: 0.6,
    roughness: 0.36,
    side: DoubleSide,
  });
  const paper = new MeshStandardMaterial({
    color: 0xcdbda3,
    roughness: 0.95,
    side: DoubleSide,
  });
  const bed = new MeshStandardMaterial({ roughness: 0.9 });
  bed.customProgramCacheKey = () => "dripper-bed";
  bed.onBeforeCompile = (shader) => {
    shader.uniforms.uNoise = { value: noise };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBed;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvBed = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vBed;\n${BEAN_NOISE}`,
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(0.035, 0.015, 0.007), vec3(0.17, 0.08, 0.035), beanNoise(vBed * 34.0));",
      );
  };

  const cone = lathe([
    [0.06, 0],
    [0.11, 0],
    [0.13, 0.1],
    [0.42, 0.14],
    [0.44, 0.17],
    [0.42, 0.2],
    [0.2, 0.22],
    [0.8, 1.08],
    [0.84, 1.1],
    [0.83, 1.13],
    [0.78, 1.12],
    [0.14, 0.22],
    [0.06, 0.1],
  ]);
  const filter = lathe([
    [0.13, 0.22],
    [0.77, 1.12],
    [0.85, 1.24],
  ]);
  const pile = new CircleGeometry(0.56, 48);
  pile.rotateX(-Math.PI / 2);
  const handleShape = new TubeGeometry(
    new CatmullRomCurve3(
      [
        [0.7, 0.98],
        [1.04, 1],
        [1.1, 0.72],
        [0.86, 0.45],
        [0.38, 0.42],
      ].map(([x, y]) => new Vector3(x, y, 0)),
    ),
    40,
    0.045,
    12,
  );
  const mound = new Mesh(pile, bed);
  mound.position.y = DRIPPER_BED;
  group.add(
    new Mesh(cone, copper),
    new Mesh(handleShape, copper),
    new Mesh(filter, paper),
    mound,
  );
  // Ручка смотрит туда же, куда у чашки.
  group.rotation.y = -0.55;

  return {
    group,
    disposables: [cone, filter, pile, handleShape, copper, paper, bed],
  };
}
