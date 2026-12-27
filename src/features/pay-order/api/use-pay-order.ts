import { useMutation, useQueryClient } from "@tanstack/react-query";

import { orderKeys, type PaymentMethod, startPayment } from "@/entities/order";

export function usePayOrder(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (method: PaymentMethod) => startPayment(token, method),
    // Скорее всего, время вышло или заказ уже оплачен — показываем как есть.
    onError: () =>
      void queryClient.invalidateQueries({ queryKey: orderKeys.track(token) }),
  });
}
