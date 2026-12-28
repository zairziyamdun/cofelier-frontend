import { describe, expect, it } from "vitest";

import { storyMoment } from "./story-moment";

const length = { workshop: 300, cup: 200 };

describe("storyMoment", () => {
  it("начинается с нуля и заканчивается полной чашкой", () => {
    expect(storyMoment(0, length)).toBe(0);
    expect(storyMoment(1, length)).toBe(3);
  });

  it("ставит стыки отрезков туда же, где они на странице", () => {
    expect(storyMoment(300 / 500, length)).toBeCloseTo(1);
    expect(storyMoment(400 / 500, length)).toBeCloseTo(2);
  });

  it("спуск камеры занимает ровно один экран прокрутки", () => {
    expect(storyMoment(350 / 500, length)).toBeCloseTo(1.5);
  });
});
