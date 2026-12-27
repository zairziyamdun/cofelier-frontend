"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import {
  isActiveStatus,
  OrderStatusBadge,
  useDeviceOrders,
  useTrackedOrders,
} from "@/entities/order";

const SHOWN = 3;

// Заказы с этого телефона: гость без аккаунта находит свой код, даже если
// закрыл вкладку. На меню — только действующие, в корзине — и прошлые.
export function DeviceOrders({ activeOnly = false }: { activeOnly?: boolean }) {
  const device = useDeviceOrders();
  const queries = useTrackedOrders(device?.tokens.slice(0, SHOWN) ?? []);
  const orders = queries.flatMap(({ data }) => {
    if (!data?.trackingToken) return [];
    const active =
      isActiveStatus(data.status) || data.status === "awaiting_payment";
    return activeOnly && !active ? [] : [data];
  });
  if (orders.length === 0) return null;

  return (
    <section
      aria-labelledby="device-orders-title"
      className="flex flex-col gap-2"
    >
      <h2 id="device-orders-title" className="font-heading text-2xl">
        {activeOnly ? "Ваш заказ" : "Ваши заказы"}
      </h2>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {orders.map((order) => (
          <li key={order.id}>
            <Link
              href={`/order/${order.trackingToken}`}
              className="flex min-h-14 items-center gap-2 p-4 hover:bg-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="font-medium">№ {order.id}</span>
                {order.pickupCode && (
                  <span className="text-muted-foreground">
                    {" "}
                    · код{" "}
                    <span className="font-semibold text-foreground">
                      {order.pickupCode}
                    </span>
                  </span>
                )}
              </span>
              <OrderStatusBadge status={order.status} />
              <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
