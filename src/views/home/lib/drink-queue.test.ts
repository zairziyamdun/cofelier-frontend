import { describe, expect, it } from "vitest";

import { depthOf, indexAt, nearestPosition, placeAt } from "./drink-queue";

describe("очередь напитков", () => {
  it("ставит выбранный вперёд, а остальные — за ним по кругу", () => {
    const depths = [0, 1, 2, 3, 4].map((index) => depthOf(index, 3, 5));
    expect(depths).toEqual([2, 3, -1, 0, 1]);
  });

  it("переносит напиток по кругу, пока его не видно", () => {
    expect(placeAt(-1).opacity).toBe(0);
    expect(placeAt(3).opacity).toBe(0);
  });

  it("едет к напитку коротким путём", () => {
    expect(nearestPosition(0, 4, 5)).toBe(5);
    expect(nearestPosition(4, 0, 5)).toBe(-1);
    expect(nearestPosition(2, 11, 5)).toBe(12);
  });

  it("короткую очередь не замыкает в круг", () => {
    expect(depthOf(0, 1, 2)).toBe(-1);
    expect(nearestPosition(0, 1, 2)).toBe(0);
  });

  it("узнаёт напиток по позиции за пределами круга", () => {
    expect(indexAt(-1, 5)).toBe(4);
    expect(indexAt(7, 5)).toBe(2);
  });
});
