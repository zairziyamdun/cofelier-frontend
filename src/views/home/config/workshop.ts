// Сцена «Мастерская»: что происходит на каком отрезке прокрутки. Доли от 0
// до 1 — общие для 3D (lib/workshop-field) и текста (lib/home-motion).

import type { BeanSpot, Layout } from "./shots";

type Range = readonly [number, number];

export const WORKSHOP = {
  /** Напитки уходят в темноту за сыплющимся зерном. */
  leave: [0.06, 0.17],
  /** Сырое зерно сыплется сверху, одно остаётся в луче. */
  rain: [0, 0.34],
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

/** Температура зерна в начале и в конце обжарки, °C. */
export const ROAST_DEGREES: Range = [24, 205];

export const WORKSHOP_SHOTS = {
  side: {
    cameraZ: 9,
    bean: [2.1, -0.25, 0, 1.6],
    rain: { count: 52, x: [-5, 6] },
    grains: 7000,
  },
  center: {
    cameraZ: 11,
    bean: [0.1, 0.05, 0, 1.15],
    rain: { count: 30, x: [-2.2, 2.2] },
    grains: 3600,
  },
} as const satisfies Record<
  Layout,
  {
    cameraZ: number;
    bean: BeanSpot;
    rain: { count: number; x: Range };
    grains: number;
  }
>;
