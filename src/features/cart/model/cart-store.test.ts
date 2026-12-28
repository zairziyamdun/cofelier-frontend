import { describe, expect, it } from "vitest";

import { type CartLine, lineKey, withReplacedLine } from "./cart-store";

const draft = (menuItemId: number, optionId: number) => ({
  menuItemId,
  name: `Товар ${menuItemId}`,
  price: 1000,
  modifiers: [{ optionId, quantity: 1, label: "Добавка", isDefault: false }],
});
const line = (
  menuItemId: number,
  optionId: number,
  quantity: number,
): CartLine => {
  const value = draft(menuItemId, optionId);
  return { ...value, key: lineKey(menuItemId, value.modifiers), quantity };
};

describe("замена добавок в корзине", () => {
  it("строка остаётся на своём месте с новыми добавками", () => {
    const cart = [line(1, 1, 2), line(2, 1, 1)];
    const next = withReplacedLine(cart, cart[0].key, draft(1, 5), 3);
    expect(next).toEqual([line(1, 5, 3), cart[1]]);
  });

  it("совпала с другой строкой — складываются, но не больше лимита", () => {
    const cart = [line(1, 1, 2), line(1, 5, 4)];
    expect(withReplacedLine(cart, cart[0].key, draft(1, 5), 2)).toEqual([
      line(1, 5, 6),
    ]);
    expect(
      withReplacedLine(cart, cart[0].key, draft(1, 5), 19)[0].quantity,
    ).toBe(20);
  });

  it("добавки не меняли — меняется только количество", () => {
    const cart = [line(1, 1, 2)];
    expect(withReplacedLine(cart, cart[0].key, draft(1, 1), 5)).toEqual([
      line(1, 1, 5),
    ]);
  });
});
