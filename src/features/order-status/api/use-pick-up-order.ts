import { useMutation, useQueryClient } from "@tanstack/react-query";

import { orderKeys, type StaffOrder } from "@/entities/order";
import { http, unwrap } from "@/shared/api";

// Выдача по коду: заказ сразу уходит из очереди.
export function usePickUpOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) =>
      unwrap(await http.POST("/api/orders/pickup", { body: { code } })),
    onSuccess: (order) =>
      queryClient.setQueryData<StaffOrder[]>(orderKeys.queue(), (queue) =>
        queue?.filter((item) => item.id !== order.id),
      ),
  });
}
