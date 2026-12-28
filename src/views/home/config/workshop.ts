// Сцена «Мастерская»: что происходит на каком отрезке прокрутки. Доли от 0
// до 1 — общие для 3D (lib/workshop-field) и текста (lib/home-motion).

import type { BeanSpot, Layout } from "./shots";

type Range = readonly [number, number];

export const WORKSHOP = {
  /** Напитки уходят в темноту за сыплющимся зерном. */
  leave: [0.06, 0.17],
  /** Сырое зерно сыплется сверху, одно остаётся в луче. */
  rain: [0.02, 0.34],
  arrive: [0.05, 0.24],
  roast: [0.4, 0.66],
  grind: [0.72, 0.94],
  /** Когда виден текст каждого шага. */
  beats: [
    [0.18, 0.41],
    [0.41, 0.71],
    [0.71, 1],
  ],
} as const satisfies Record<string, Range | readonly Range[]>;

/** «Ваша чашка»: отрезки после «Мастерской», см. lib/story-moment. */
export const CUP = {
  /** Струя дотекает до чашки. */
  reach: [1.2, 1.6],
  fill: [1.6, 2.85],
  /** Помол кончился, за ним иссякает и струя. */
  drain: [2.45, 2.75],
  stop: [2.72, 2.92],
  /** На телефоне струи нет: помол тает, пока камера уходит к чашке. */
  melt: [0.94, 1.32],
} as const satisfies Record<string, Range>;

/** Температура зерна в начале и в конце обжарки, °C. */
export const ROAST_DEGREES: Range = [24, 205];

export const WORKSHOP_SHOTS = {
  side: {
    cameraZ: 9,
    dripper: { y: 1.02, scale: 0.82 },
    cup: { x: 2.1, y: -1.75, scale: 1.12, lower: 0 },
    bean: [2.1, -0.25, 0, 1.6],
    rain: { count: 52, x: [-5, 6] },
    grains: 7000,
  },
  center: {
    cameraZ: 11,
    dripper: { y: 2.68, scale: 0.62 },
    cup: { x: 0.1, y: 0.35, scale: 0.66, lower: 0.42 },
    bean: [0.1, 0.05, 0, 1.15],
    rain: { count: 30, x: [-2.2, 2.2] },
    grains: 3600,
  },
} as const satisfies Record<
  Layout,
  {
    cameraZ: number;
    /** Воронка над чашкой: место от середины экрана, где стоит чашка. На
     *  телефоне к концу спуска она уходит под шапку — там место заголовку. */
    dripper: { y: number; scale: number };
    /** Место чашки от середины экрана; lower — на сколько опустить её на низком экране. */
    cup: { x: number; y: number; scale: number; lower: number };
    bean: BeanSpot;
    rain: { count: number; x: Range };
    grains: number;
  }
>;
