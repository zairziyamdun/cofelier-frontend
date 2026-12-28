"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  type PaymentMethod,
  PaymentMethodPicker,
  useDeviceOrders,
} from "@/entities/order";
import { formatPrice } from "@/shared/lib/format-price";
import { openPayment } from "@/shared/lib/redirect";
import { Button } from "@/shared/ui/button";
import { FormError } from "@/shared/ui/input";

import { usePayOrder } from "../api/use-pay-order";

// Повторная оплата на странице заказа: отказались или закрыли банк.
export function PayOrderForm({
  token,
  total,
}: {
  token: string;
  total: number;
}) {
  const router = useRouter();
  const device = useDeviceOrders();
  const [chosen, setMethod] = useState<PaymentMethod | null>(null);
  const method = chosen ?? device?.method ?? "kaspi";
  const pay = usePayOrder(token);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        pay.mutate(method, {
          onSuccess: (url) => openPayment(url, router.push),
        });
      }}
    >
      <PaymentMethodPicker value={method} onChange={setMethod} />
      <FormError error={pay.error} />
      <Button
        type="submit"
        size="lg"
        className="min-h-12 rounded-full bg-copper text-base text-charcoal hover:bg-copper/85"
        disabled={pay.isPending}
      >
        {pay.isPending ? "Открываем оплату…" : `Оплатить ${formatPrice(total)}`}
      </Button>
    </form>
  );
}
