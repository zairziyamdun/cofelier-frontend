import { describe, expect, it } from "vitest";

import { firstLevel, LEVELS, Quality } from "./quality";

const feed = (
  quality: Quality,
  frames: number,
  dt: (level: number) => number,
) => {
  for (let index = 0; index < frames; index += 1)
    quality.frame(dt(quality.level));
};

describe("Quality", () => {
  it("на быстром устройстве ничего не снижает", () => {
    const quality = new Quality();
    feed(quality, 2000, () => 1 / 60);
    expect(quality.level).toBe(0);
  });

  it("один медленный замер — ещё не повод", () => {
    const quality = new Quality();
    feed(quality, 34, () => 1 / 30);
    feed(quality, 500, () => 1 / 60);
    expect(quality.level).toBe(0);
  });

  it("слабая видеокарта: снижает, пока не станет плавно, и не прыгает", () => {
    const quality = new Quality();
    const dt = (level: number) => (level >= 2 ? 1 / 60 : 1 / 40);
    feed(quality, 1000, dt);
    expect(quality.level).toBe(2);
    feed(quality, 5000, dt);
    expect(quality.level).toBe(2);
  });

  it("экран держит 30 кадров: возвращает полную чёткость", () => {
    const quality = new Quality();
    feed(quality, 2000, () => 1 / 30);
    expect(quality.level).toBe(0);
  });

  it("слабое по приметам, но быстрое: поднимается до полной", () => {
    const quality = new Quality(1);
    feed(quality, 1000, () => 1 / 60);
    expect(quality.level).toBe(0);
  });

  it("совсем слабое остаётся на худшем уровне", () => {
    const quality = new Quality();
    feed(quality, 3000, (level) => (1 / 20) * LEVELS[level] ** 2);
    expect(quality.level).toBe(LEVELS.length - 1);
  });
});

describe("firstLevel", () => {
  it("снижает только телефону с малой памятью", () => {
    expect(firstLevel(true, 2)).toBe(1);
    expect(firstLevel(true, 8)).toBe(0);
    expect(firstLevel(true)).toBe(0);
    expect(firstLevel(false, 2)).toBe(0);
  });
});
