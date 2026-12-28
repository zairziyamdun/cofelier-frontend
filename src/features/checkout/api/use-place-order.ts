import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  orderKeys,
  type PaymentMethod,
  rememberPlacedOrder,
  startPayment,
} from "@/entities/order";
import { http, unwrap, type ApiSchemas } from "@/shared/api";

type PlaceOrderInput = {
  body: ApiSchemas["CreateOrderDto"];
  method: PaymentMethod;
};

// Оформить и сразу начать оплату; результат — куда вести гостя.
export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ body, method }: PlaceOrderInput): Promise<string> => {
      const order = unwrap(await http.POST("/api/orders", { body }));
      const token = order.trackingToken ?? "";
      rememberPlacedOrder(token, body.phone, method);
      queryClient.setQueryData(orderKeys.track(token), order);
      try {
        return await startPayment(token, method);
      } catch {
        // Заказ уже создан: не оформлять второй, а оплатить на его странице.
        return `/order/${token}`;
      }
    },
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: orderKeys.my() }),
  });
}
