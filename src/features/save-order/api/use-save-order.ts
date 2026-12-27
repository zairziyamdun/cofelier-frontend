import { useMutation, useQueryClient } from "@tanstack/react-query";

import { orderKeys } from "@/entities/order";
import { http, unwrap } from "@/shared/api";

export function useSaveOrder(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await http.POST("/api/orders/track/{token}/claim", {
          params: { path: { token } },
        }),
      ),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.track(token), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.my() });
      void queryClient.invalidateQueries({ queryKey: orderKeys.repeats() });
    },
  });
}
