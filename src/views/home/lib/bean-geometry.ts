import { BufferAttribute, BufferGeometry, MathUtils } from "three";

import { type Pause, sliced } from "./pace";

// Половины длины, ширины и толщины зерна: одна сторона плоская, другая — спинка.
const LENGTH = 1;
const WIDTH = 0.7;
const FLAT = 0.21;
const DOME = 0.46;

const bell = (distance: number, width: number) =>
  Math.exp(-((distance / width) ** 2));

// Борозда идёт не по линейке, а лёгкой буквой S — как у настоящего зерна.
const grooveAt = (x: number) =>
  0.055 * Math.sin(x * 2.9 + 0.4) + 0.012 * Math.sin(x * 11);

/**
 * Кофейное зерно формулой, без файла модели: длинная ось — X, борозда
 * смотрит в +Y. Атрибут crease — близость к борозде, по нему материал
 * красит края и светлую плёнку внутри; gap — расстояние до борозды со
 * знаком, по нему зерно раскрывается на две половины. Считается кусками:
 * у подробного зерна десятки тысяч граней.
 */
export async function createBeanGeometry(
  rings: number,
  segments: number,
  pause: Pause,
) {
  const slice = sliced(pause);
  const positions: number[] = [];
  const crease: number[] = [];
  const gap: number[] = [];
  const index: number[] = [];

  const push = (x: number, angle: number, radius: number) => {
    const up = Math.cos(angle);
    // Концы разной полноты, бока чуть неровные — зерно не идеальный овал.
    const taper = 1 + 0.07 * x - 0.03 * Math.sin(x * 4 + 1);
    const side = Math.sin(angle) * radius;
    let z = side * WIDTH * taper;
    const flat = up > 0;
    let y = flat
      ? Math.pow(up, 0.62) * Math.pow(radius, 0.8) * FLAT
      : up * radius * DOME * (1 + 0.05 * Math.sin(x * 3 + 2));
    y += 0.012 * Math.sin(x * 7 + z * 5) + 0.008 * Math.sin(z * 13 - x * 6);

    let near = 0;
    // Ряды вершин идут вдоль борозды — иначе край раскрытой щели зубчатый.
    const across = z;
    const bend = grooveAt(x) * MathUtils.smoothstep(radius, 0, 0.5);
    if (flat) {
      z += bend * bell(z, 0.3);
      const distance = z - bend;
      const ends = MathUtils.smoothstep(1 - Math.abs(x), 0.02, 0.3);
      near = bell(distance, 0.05) * ends;
      // Узкая щель, заваленные внутрь края и валики по сторонам от неё.
      y -= ends * 0.24 * bell(distance, 0.032);
      y -= ends * 0.04 * bell(distance, 0.12);
      y += ends * 0.02 * bell(Math.abs(distance) - 0.24, 0.12);
      z -= ends * 0.016 * Math.sign(distance) * bell(distance, 0.09);
    }
    positions.push(x * LENGTH, y, z);
    crease.push(near);
    gap.push(across);
  };

  push(-1, 0, 0);
  for (let ring = 1; ring < rings; ring += 1) {
    if (slice.due()) await slice.rest();
    const x = -Math.cos((ring / rings) * Math.PI);
    const radius = Math.pow(1 - Math.pow(Math.abs(x), 2.25), 0.5);
    for (let segment = 0; segment < segments; segment += 1) {
      // Вершины гуще у борозды: там форма меняется быстрее всего.
      const t = (segment / segments) * 2 - 1;
      push(x, Math.PI * Math.sign(t) * Math.pow(Math.abs(t), 1.7), radius);
    }
  }
  push(1, 0, 0);

  const last = positions.length / 3 - 1;
  const at = (ring: number, segment: number) =>
    1 + (ring - 1) * segments + (segment % segments);
  for (let segment = 0; segment < segments; segment += 1) {
    if (slice.due()) await slice.rest();
    index.push(0, at(1, segment + 1), at(1, segment));
    index.push(last, at(rings - 1, segment), at(rings - 1, segment + 1));
    for (let ring = 1; ring < rings - 1; ring += 1) {
      const [a, b] = [at(ring, segment), at(ring, segment + 1)];
      const [c, d] = [at(ring + 1, segment), at(ring + 1, segment + 1)];
      index.push(a, b, c, b, d, c);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  geometry.setAttribute(
    "crease",
    new BufferAttribute(new Float32Array(crease), 1),
  );
  geometry.setAttribute("gap", new BufferAttribute(new Float32Array(gap), 1));
  geometry.setIndex(index);
  await pause();
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
