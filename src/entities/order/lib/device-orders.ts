import { paymentMethods } from "../config/payment-methods";
import type { PaymentMethod } from "../model/types";

// Что телефон помнит о заказах гостя: номер, последние заказы и какой из них
// оформлен из текущей корзины. Секреты ссылок — единственный «вход» гостя.
export type DeviceOrders = {
  phone: string;
  // Чем платили в прошлый раз — выбираем сразу.
  method: PaymentMethod | null;
  // Секреты ссылок, новые сверху.
  tokens: string[];
  // Последний оплаченный — его предлагаем повторить.
  lastPaidToken: string | null;
  // Заказ из корзины, которая ещё не очищена: ждём оплаты.
  cartToken: string | null;
};

export const MAX_DEVICE_ORDERS = 10;

export const emptyDeviceOrders: DeviceOrders = {
  phone: "",
  method: null,
  tokens: [],
  lastPaidToken: null,
  cartToken: null,
};

const textOrNull = (value: unknown) =>
  typeof value === "string" && value !== "" ? value : null;

// Хранилище могли испортить или записать старой версией сайта — берём годное.
export function parseDeviceOrders(raw: string | null): DeviceOrders {
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (typeof parsed !== "object" || parsed === null) return emptyDeviceOrders;
    const value = parsed as Record<string, unknown>;
    return {
      phone: textOrNull(value.phone) ?? "",
      method:
        paymentMethods.find(({ value: known }) => known === value.method)
          ?.value ?? null,
      tokens: Array.isArray(value.tokens)
        ? value.tokens
            .filter((token): token is string => typeof token === "string")
            .slice(0, MAX_DEVICE_ORDERS)
        : [],
      lastPaidToken: textOrNull(value.lastPaidToken),
      cartToken: textOrNull(value.cartToken),
    };
  } catch {
    return emptyDeviceOrders;
  }
}

export function withPlacedOrder(
  current: DeviceOrders,
  token: string,
  phone: string,
  method: PaymentMethod,
): DeviceOrders {
  return {
    ...current,
    phone,
    method,
    tokens: [token, ...current.tokens.filter((item) => item !== token)].slice(
      0,
      MAX_DEVICE_ORDERS,
    ),
    cartToken: token,
  };
}

// Оплачен: «повторить» — про него; корзина этого заказа больше не нужна.
export function withPaidOrder(
  current: DeviceOrders,
  token: string,
): DeviceOrders {
  return {
    ...current,
    lastPaidToken: token,
    cartToken: current.cartToken === token ? null : current.cartToken,
  };
}
