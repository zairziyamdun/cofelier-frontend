import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { orderKeys } from "@/entities/order";
import { http, unwrap } from "@/shared/api";

export function useTestPayment(externalId: string) {
  return useQuery({
    queryKey: orderKeys.testPayment(externalId),
    queryFn: async () =>
      unwrap(
        await http.GET("/api/payments/test/{externalId}", {
          params: { path: { externalId } },
        }),
      ),
  });
}

export function useResolveTestPayment(externalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: "confirm" | "decline") => {
      const init = { params: { path: { externalId } } };
      return unwrap(
        action === "confirm"
          ? await http.POST("/api/payments/test/{externalId}/confirm", init)
          : await http.POST("/api/payments/test/{externalId}/decline", init),
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orderKeys.all }),
  });
}
