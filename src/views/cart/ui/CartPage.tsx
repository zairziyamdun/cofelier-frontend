import { Suspense } from "react";

import { StudioMain } from "@/shared/ui/studio-main";
import { DeviceOrders } from "@/widgets/device-orders";

import { CartScreen } from "./CartScreen";

export function CartPage() {
  return (
    <StudioMain>
      <h1 className="mb-5 font-heading text-5xl leading-none tracking-tight md:mb-10 md:text-7xl">
        Ваш заказ
      </h1>
      <div className="flex flex-col gap-12">
        <Suspense
          fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}
        >
          <CartScreen />
        </Suspense>
        <DeviceOrders />
      </div>
    </StudioMain>
  );
}
