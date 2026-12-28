"use client";

import { useParams, useRouter } from "next/navigation";

import { paymentMethodLabel } from "@/entities/order";
import { formatPrice } from "@/shared/lib/format-price";
import { Button } from "@/shared/ui/button";
import { FormError } from "@/shared/ui/input";

import { useResolveTestPayment, useTestPayment } from "../api/use-test-payment";

// Играет роль банка: подтвердить или отказаться, и обратно к заказу.
export function TestPaymentForm() {
  const { paymentId } = useParams<{ paymentId: string }>();
  const router = useRouter();
  const payment = useTestPayment(paymentId);
  const resolve = useResolveTestPayment(paymentId);

  if (payment.isPending) {
    return (
      <div
        role="status"
        aria-label="Загружаем оплату"
        className="h-48 animate-pulse rounded-xl bg-muted"
      />
    );
  }

  if (payment.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>{payment.error.message}</p>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 px-6"
          onClick={() => void payment.refetch()}
        >
          Попробовать снова
        </Button>
      </div>
    );
  }

  const { orderId, amount, method, status, trackingToken } = payment.data;
  const orderPath = trackingToken ? `/order/${trackingToken}` : "/menu";

  if (status !== "pending") {
    return (
      <div className="flex flex-col gap-4">
        <p>Эта оплата уже завершена.</p>
        <Button
          type="button"
          size="lg"
          className="min-h-12"
          onClick={() => router.replace(orderPath)}
        >
          К заказу № {orderId}
        </Button>
      </div>
    );
  }

  // replace: «назад» с заказа ведёт в корзину, а не на завершённую оплату.
  const finish = (action: "confirm" | "decline") =>
    resolve.mutate(action, { onSuccess: () => router.replace(orderPath) });

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
        <dt className="text-muted-foreground">Заказ</dt>
        <dd className="text-right">№ {orderId}</dd>
        <dt className="text-muted-foreground">Способ</dt>
        <dd className="text-right">{paymentMethodLabel(method)}</dd>
        <dt className="text-muted-foreground">Сумма</dt>
        <dd className="text-right text-xl font-semibold text-copper">
          {formatPrice(amount)}
        </dd>
      </dl>
      <FormError error={resolve.error} />
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          size="lg"
          className="min-h-12 rounded-full bg-copper text-base text-charcoal hover:bg-copper/85"
          disabled={resolve.isPending}
          onClick={() => finish("confirm")}
        >
          Оплатить
        </Button>
        <Button
          type="button"
          size="lg"
          variant="ghost"
          className="min-h-12"
          disabled={resolve.isPending}
          onClick={() => finish("decline")}
        >
          Отказаться
        </Button>
      </div>
    </div>
  );
}
