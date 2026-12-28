import { describe, expect, it } from "vitest";

import { fillTarget, type LoadingPart } from "./home-loading";

const fill = (...parts: LoadingPart[]) => fillTarget(new Set(parts));

describe("fillTarget", () => {
  it("растёт с каждой готовой частью и доходит до единицы только в конце", () => {
    const steps = [
      fill(),
      fill("fonts"),
      fill("fonts", "hero"),
      fill("fonts", "hero", "workshop"),
    ];
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(steps[0]).toBeGreaterThan(0);
    expect(steps[2]).toBeLessThan(1);
    expect(steps[3]).toBe(1);
  });

  it("не обгоняет себя, если части пришли не по порядку", () => {
    expect(fill("hero")).toBeLessThan(1);
    expect(fill("hero", "workshop")).toBeLessThan(1);
  });
});
