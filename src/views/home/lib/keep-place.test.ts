import { describe, expect, it, vi } from "vitest";

import { placeAt, scrollOf } from "./keep-place";

vi.mock("@/shared/lib/gsap", () => ({ ScrollTrigger: {} }));

const PORTRAIT = [0, 600, 1000, 3000, 4000];
const LANDSCAPE = [0, 300, 700, 1900, 2300];

describe("placeAt", () => {
  it("находит отрезок и долю", () => {
    expect(placeAt(PORTRAIT, 0)).toEqual({ part: 0, share: 0 });
    expect(placeAt(PORTRAIT, 2000)).toEqual({ part: 2, share: 0.5 });
    expect(placeAt(PORTRAIT, 4000)).toEqual({ part: 3, share: 1 });
  });

  it("за краями страницы не уходит дальше края", () => {
    expect(placeAt(PORTRAIT, -50)).toEqual({ part: 0, share: 0 });
    expect(placeAt(PORTRAIT, 9000)).toEqual({ part: 3, share: 1 });
  });

  it("пустой отрезок не ломает расчёт", () => {
    expect(placeAt([0, 0, 100], 0)).toEqual({ part: 1, share: 0 });
  });
});

describe("scrollOf", () => {
  it("после поворота — та же сцена", () => {
    expect(scrollOf(LANDSCAPE, placeAt(PORTRAIT, 2000))).toBe(1300);
  });

  it("поворот туда и обратно возвращает на место", () => {
    const there = scrollOf(LANDSCAPE, placeAt(PORTRAIT, 800));
    expect(scrollOf(PORTRAIT, placeAt(LANDSCAPE, there))).toBeCloseTo(800);
  });
});
