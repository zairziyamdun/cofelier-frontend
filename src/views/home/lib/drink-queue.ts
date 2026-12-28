// Очередь напитков в луче: первый стоит перед зрителем, остальные уходят
// вглубь к источнику света. Место — это глубина: 0 — выбранный, 1 — следующий.

export type Place = {
  /** Сдвиг от места выбранного напитка, в ширинах стакана. */
  x: number;
  y: number;
  scale: number;
  opacity: number;
  /** Насколько предмет не в фокусе и в тени: 0…1 и дальше. */
  haze: number;
};

/** Короче трёх соседей круг не замкнуть незаметно — очередь просто линейная. */
export const MIN_LOOP = 4;

/** Глубина напитка index, когда очередь пролистана до position. */
export function depthOf(index: number, position: number, count: number) {
  const depth = index - position;
  if (count < MIN_LOOP) return depth;
  // Круг замкнут за спиной зрителя: там напиток не виден.
  return ((((depth + 1) % count) + count) % count) - 1;
}

/** Ближайшая позиция, на которой выбран index: очередь едет коротким путём. */
export function nearestPosition(
  index: number,
  position: number,
  count: number,
) {
  if (count < MIN_LOOP) return index;
  const turns = Math.round((position - index) / count);
  return index + turns * count;
}

/** Номер выбранного напитка для позиции (она растёт без ограничений). */
export function indexAt(position: number, count: number) {
  return ((Math.round(position) % count) + count) % count;
}

export function placeAt(depth: number): Place {
  if (depth < 0) {
    // Уходящий напиток проплывает мимо зрителя и тает.
    const near = -depth;
    return {
      x: -1.5 * near,
      y: 0.35 * near,
      scale: 1 + 0.45 * near,
      opacity: Math.max(0, 1 - near * 1.5),
      haze: near * 1.6,
    };
  }
  const scale = 1 / (1 + 0.5 * depth);
  return {
    x: 1.95 * (1 - scale) * (1 + 0.42 * depth),
    y: -1.05 * (1 - scale),
    scale,
    opacity: Math.min(1, Math.max(0, 3 - depth)),
    haze: Math.min(1, depth * 0.45),
  };
}
