import { describe, expect, it } from "vitest";

import {
  emptyDeviceOrders,
  MAX_DEVICE_ORDERS,
  parseDeviceOrders,
  withPaidOrder,
  withPlacedOrder,
} from "./device-orders";

describe("заказы на этом устройстве", () => {
  it("испорченное хранилище не ломает сайт", () => {
    expect(parseDeviceOrders(null)).toEqual(emptyDeviceOrders);
    expect(parseDeviceOrders("не json")).toEqual(emptyDeviceOrders);
    expect(parseDeviceOrders("null")).toEqual(emptyDeviceOrders);
    expect(
      parseDeviceOrders('{"tokens":["a",1],"phone":7,"method":"cash"}'),
    ).toEqual({
      ...emptyDeviceOrders,
      tokens: ["a"],
    });
  });

  it("новый заказ — сверху, без повторов и не больше лимита", () => {
    let orders = emptyDeviceOrders;
    for (let index = 0; index < MAX_DEVICE_ORDERS + 3; index += 1) {
      orders = withPlacedOrder(orders, `t${index}`, "+77001234567", "halyk");
    }
    expect(orders.tokens).toHaveLength(MAX_DEVICE_ORDERS);
    expect(orders.tokens[0]).toBe(`t${MAX_DEVICE_ORDERS + 2}`);
    expect(
      withPlacedOrder(orders, "t5", "1", "card").tokens.slice(0, 1),
    ).toEqual(["t5"]);
    expect(orders.phone).toBe("+77001234567");
    expect(orders.method).toBe("halyk");
  });

  it("оплата освобождает корзину только своего заказа", () => {
    const placed = withPlacedOrder(emptyDeviceOrders, "b", "1", "card");
    expect(withPaidOrder(placed, "b")).toMatchObject({
      lastPaidToken: "b",
      cartToken: null,
    });
    expect(withPaidOrder(placed, "a").cartToken).toBe("b");
  });
});
