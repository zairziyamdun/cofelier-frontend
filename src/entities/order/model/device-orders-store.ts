"use client";

import { useSyncExternalStore } from "react";

import {
  type DeviceOrders,
  parseDeviceOrders,
  withPaidOrder,
  withPlacedOrder,
} from "../lib/device-orders";
import type { PaymentMethod } from "./types";

const STORAGE_KEY = "cofelier-orders";

let state: DeviceOrders | null = null;
const listeners = new Set<() => void>();

function readStorage(): DeviceOrders {
  try {
    return parseDeviceOrders(localStorage.getItem(STORAGE_KEY));
  } catch {
    return parseDeviceOrders(null);
  }
}

function getSnapshot(): DeviceOrders {
  state ??= readStorage();
  return state;
}

function setState(next: DeviceOrders) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Приватный режим: помним до закрытия вкладки.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    state = readStorage();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// null — на сервере и при гидратации: «ещё не знаем».
export function useDeviceOrders(): DeviceOrders | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function rememberPlacedOrder(
  token: string,
  phone: string,
  method: PaymentMethod,
) {
  setState(withPlacedOrder(getSnapshot(), token, phone, method));
}

export function rememberPaidOrder(token: string) {
  setState(withPaidOrder(getSnapshot(), token));
}
