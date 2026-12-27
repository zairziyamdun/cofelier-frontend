"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import {
  type Order,
  OrderLines,
  OrderStatusBadge,
  rememberPaidOrder,
  statusHints,
  useDeviceOrders,
  useTrackedOrder,
} from "@/entities/order";
import { clearCart } from "@/features/cart";
import { PayOrderForm } from "@/features/pay-order";
import { SaveOrderToAccount } from "@/features/save-order";
import { phoneHref, site } from "@/shared/config";
import { formatTime } from "@/shared/lib/format-time";
import { cn } from "@/shared/lib/utils";
import { Button, buttonVariants } from "@/shared/ui/button";

import { OrderSteps } from "./OrderSteps";

// Страница заказа по ссылке: оплатить, увидеть код и дождаться готовности.
export function OrderTracker() {
  const { token } = useParams<{ token: string }>();
  const query = useTrackedOrder(token);
  const device = useDeviceOrders();
  const isPaid = query.data?.paymentStatus === "paid";
  const holdsCart = device?.cartToken === token;

  // Корзина лежит в localStorage до оплаты: отказ от неё не должен терять
  // выбор гостя. Очищаем, когда сервер подтвердил деньги.
  useEffect(() => {
    if (!isPaid || !holdsCart) return;
    clearCart();
    rememberPaidOrder(token);
  }, [isPaid, holdsCart, token]);

  if (query.isPending) {
    return (
      <div
        role="status"
        aria-label="Загружаем заказ"
        className="h-96 animate-pulse rounded-2xl bg-muted"
      />
    );
  }

  if (!query.data) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-border p-6">
        <p>{query.error?.message}</p>
        <Button
          type="button"
          className="min-h-11 px-6"
          onClick={() => void query.refetch()}
        >
          Попробовать снова
        </Button>
      </div>
    );
  }

  const order = query.data;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-heading text-3xl">Заказ № {order.id}</h1>
          <OrderStatusBadge status={order.status} />
        </header>
        <OrderState order={order} token={token} />
      </section>

      <section
        aria-label="Состав заказа"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6"
      >
        <p className="text-sm text-muted-foreground">
          {order.pickupAt
            ? `Заберёте к ${formatTime(order.pickupAt)}`
            : "Как можно скорее"}
          {" · "}
          {site.address}
        </p>
        <OrderLines order={order} />
        {order.comment && (
          <p className="text-sm text-muted-foreground">«{order.comment}»</p>
        )}
      </section>

      <p className="text-center text-sm text-muted-foreground">
        Вопрос по заказу?{" "}
        <a
          href={phoneHref(site.phone)}
          className="inline-flex min-h-11 items-center text-copper"
        >
          {site.phone}
        </a>
      </p>
      {!order.inAccount && order.paymentStatus !== "unpaid" && (
        <SaveOrderToAccount token={token} />
      )}
    </div>
  );
}

function OrderState({ order, token }: { order: Order; token: string }) {
  if (order.status === "awaiting_payment") {
    return (
      <>
        <p role="status">
          {order.lastPaymentFailed
            ? "Оплата не прошла. Деньги не списаны — попробуйте ещё раз или выберите другой способ."
            : "Оплатите заказ — и бариста сразу его увидит."}
          {order.payUntil && ` Держим заказ до ${formatTime(order.payUntil)}.`}
        </p>
        <PayOrderForm token={token} total={order.total} />
      </>
    );
  }

  if (order.status === "cancelled") {
    return (
      <>
        <p role="status">{cancelledText(order)}</p>
        <Link
          href={order.paymentStatus === "unpaid" ? "/cart" : "/menu"}
          className={cn(buttonVariants({ size: "lg" }), "min-h-12")}
        >
          {order.paymentStatus === "unpaid" ? "Вернуться в корзину" : "В меню"}
        </Link>
      </>
    );
  }

  if (order.status === "completed") {
    return (
      <>
        <p role="status">Заказ выдан. Приятного кофе!</p>
        <Link
          href="/menu"
          className={cn(buttonVariants({ size: "lg" }), "min-h-12")}
        >
          Заказать ещё
        </Link>
      </>
    );
  }

  return (
    <>
      {order.pickupCode && (
        <div
          className={cn(
            "flex flex-col items-center gap-1 rounded-xl p-6 text-center",
            order.status === "ready"
              ? "bg-copper text-charcoal"
              : "bg-copper/10",
          )}
        >
          <p className="text-sm">Код выдачи — назовите его бариста</p>
          <p className="font-heading text-6xl tracking-[0.15em] lining-nums tabular-nums">
            {order.pickupCode}
          </p>
        </div>
      )}
      <p role="status" className="text-center text-lg font-medium">
        {statusHints[order.status]}
      </p>
      <OrderSteps status={order.status} />
    </>
  );
}

function cancelledText(order: Order): string {
  switch (order.paymentStatus) {
    case "refunded":
      return "Заказ отменён, деньги вернули.";
    case "refunding":
    case "paid":
      return "Заказ отменён, возвращаем деньги.";
    case "unpaid":
      return "Заказ не оплатили вовремя, поэтому он отменён.";
    default:
      return "Заказ отменён.";
  }
}
