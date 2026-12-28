import { Suspense } from "react";

import { TestPaymentForm } from "@/features/test-payment";
import { StudioMain } from "@/shared/ui/studio-main";

export function TestPaymentPage() {
  return (
    <StudioMain className="max-w-md">
      <div className="flex flex-col gap-6 rounded-2xl border border-dashed border-copper bg-card p-4 sm:p-6">
        <header className="flex flex-col gap-2">
          <h1 className="font-heading text-3xl">Тестовая оплата</h1>
          <p className="text-muted-foreground">
            Это не банк: деньги не списываются, данные карты не нужны.
          </p>
        </header>
        <Suspense
          fallback={<div className="h-48 animate-pulse rounded-xl bg-muted" />}
        >
          <TestPaymentForm />
        </Suspense>
      </div>
    </StudioMain>
  );
}
