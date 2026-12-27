import { http, unwrap } from "@/shared/api";

import type { PaymentMethod } from "../model/types";

// Начать оплату; ответ — куда отправить гостя (страница банка или путь сайта).
export async function startPayment(
  token: string,
  method: PaymentMethod,
): Promise<string> {
  const { redirectUrl } = unwrap(
    await http.POST("/api/orders/track/{token}/pay", {
      params: { path: { token } },
      body: { method },
    }),
  );
  return redirectUrl;
}
