import { Suspense } from "react";

import { RegisterForm } from "@/features/auth/register";

import { AuthCard } from "./AuthCard";

export function RegisterPage() {
  return (
    <AuthCard
      title="Регистрация"
      description="Необязательно: заказать можно и без аккаунта. С ним история заказов видна на всех устройствах."
    >
      {/* Форма читает ?next= из адреса — с cacheComponents это только под Suspense. */}
      <Suspense fallback={<div className="h-96" />}>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
