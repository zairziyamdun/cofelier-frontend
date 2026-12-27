import { queryOptions, useQueries, useQuery } from "@tanstack/react-query";

import { http, unwrap } from "@/shared/api";

import { isActiveStatus } from "../lib/status";
import type { Order, RepeatOrder, StaffOrder } from "../model/types";

// Откуда берётся «прошлый заказ»: из аккаунта или по ссылке с этого телефона.
export type RepeatSource = "account" | { token: string };

const TRACK_POLL_MS = 5_000;

export const orderKeys = {
  all: ["orders"] as const,
  my: () => [...orderKeys.all, "my"] as const,
  queue: () => [...orderKeys.all, "queue"] as const,
  repeats: () => [...orderKeys.all, "repeat"] as const,
  repeat: (source: RepeatSource) => [...orderKeys.repeats(), source] as const,
  track: (token: string) => [...orderKeys.all, "track", token] as const,
  testPayment: (externalId: string) =>
    [...orderKeys.all, "test-payment", externalId] as const,
};

export function myOrdersQueryOptions() {
  return queryOptions({
    queryKey: orderKeys.my(),
    queryFn: async (): Promise<Order[]> =>
      unwrap(await http.GET("/api/orders/my")),
  });
}

export function orderQueueQueryOptions() {
  return queryOptions({
    queryKey: orderKeys.queue(),
    queryFn: async (): Promise<StaffOrder[]> =>
      unwrap(await http.GET("/api/orders/queue")),
  });
}

// Оба списка обновляет WebSocket (useLiveOrders) — повторно не опрашиваем.
export function useMyOrders() {
  return useQuery({ ...myOrdersQueryOptions(), staleTime: Infinity });
}

export function useOrderQueue() {
  return useQuery({ ...orderQueueQueryOptions(), staleTime: Infinity });
}

// Последний заказ для «Повторить», проверенный сервером по текущему меню.
// null — повторять нечего: гость ещё не заказывал или это сотрудник.
export function useRepeatOrder(source: RepeatSource | null) {
  return useQuery({
    queryKey: orderKeys.repeat(source ?? "account"),
    queryFn: async (): Promise<RepeatOrder> =>
      unwrap(
        typeof source === "object" && source !== null
          ? await http.GET("/api/orders/track/{token}/repeat", {
              params: { path: { token: source.token } },
            })
          : await http.GET("/api/orders/my/repeat"),
      ),
    enabled: source !== null,
  });
}

// Гость без входа в WebSocket не пускается — его заказ опрашиваем, пока он
// меняется. Скрытую вкладку не опрашиваем: вернулись — запрос сразу.
export function trackedOrderQueryOptions(token: string) {
  return queryOptions({
    queryKey: orderKeys.track(token),
    queryFn: async (): Promise<Order> =>
      unwrap(
        await http.GET("/api/orders/track/{token}", {
          params: { path: { token } },
        }),
      ),
    staleTime: 0,
    refetchInterval: ({ state }) => {
      const status = state.data?.status;
      return status && (isActiveStatus(status) || status === "awaiting_payment")
        ? TRACK_POLL_MS
        : false;
    },
  });
}

export function useTrackedOrder(token: string) {
  return useQuery(trackedOrderQueryOptions(token));
}

export function useTrackedOrders(tokens: string[]) {
  return useQueries({ queries: tokens.map(trackedOrderQueryOptions) });
}
