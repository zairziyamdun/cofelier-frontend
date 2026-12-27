import { Suspense } from "react";

import { OrderTracker } from "@/widgets/order-tracker";

export function OrderPage() {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-8 md:py-12">
      {/* Секрет заказа — в адресе: с cacheComponents это только под Suspense. */}
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}
      >
        <OrderTracker />
      </Suspense>
    </main>
  );
}
