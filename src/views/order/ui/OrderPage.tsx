import { Suspense } from "react";

import { StudioMain } from "@/shared/ui/studio-main";
import { OrderTracker } from "@/widgets/order-tracker";

export function OrderPage() {
  return (
    <StudioMain className="max-w-lg">
      {/* Секрет заказа — в адресе: с cacheComponents это только под Suspense. */}
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}
      >
        <OrderTracker />
      </Suspense>
    </StudioMain>
  );
}
