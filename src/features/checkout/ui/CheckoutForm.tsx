"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { isStaff, useCurrentUser } from "@/entities/user";
import {
  type PaymentMethod,
  PaymentMethodPicker,
  useDeviceOrders,
} from "@/entities/order";
import { ApiError, type ApiSchemas } from "@/shared/api";
import { formatPrice } from "@/shared/lib/format-price";
import { openPayment } from "@/shared/lib/redirect";
import { Button } from "@/shared/ui/button";
import { Field, FormError, Input, Select, Textarea } from "@/shared/ui/input";

import { usePlaceOrder } from "../api/use-place-order";
import { pickupSlots } from "../lib/pickup-slots";

type CheckoutFormProps = {
  lines: ApiSchemas["OrderLineDto"][];
  total: number;
  // Сервер ответил 409: цены или наличие в меню изменились — обновить корзину.
  onStale?: () => void;
};

export function CheckoutForm({ lines, total, onStale }: CheckoutFormProps) {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const device = useDeviceOrders();
  const [method, setMethod] = useState<PaymentMethod>("kaspi");
  const placeOrder = usePlaceOrder();
  // Слоты считаются один раз при открытии формы: время не «прыгает» под рукой.
  const [slots] = useState(() => pickupSlots(new Date()));

  if (user && isStaff(user.role)) {
    return (
      <p className="rounded-xl border border-dashed border-border p-4 text-muted-foreground sm:p-6">
        Предзаказ оформляют клиенты. Вы вошли как сотрудник.
      </p>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const pickupAt = String(form.get("pickupAt") ?? "");
    placeOrder.mutate(
      {
        method,
        body: {
          items: lines,
          phone: String(form.get("phone") ?? ""),
          comment: String(form.get("comment") ?? ""),
          pickupAt: pickupAt || null,
          // Сумма, которую видит гость: разошлась с сервером — заказ не пройдёт молча.
          expectedTotal: total,
        },
      },
      // Корзину не трогаем: её очистит страница заказа, когда оплата пройдёт.
      { onSuccess: (url) => openPayment(url, router.push) },
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      <Field
        label="Телефон"
        htmlFor="checkout-phone"
        hint="Позвоним, только если что-то не так с заказом."
      >
        <Input
          id="checkout-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="+7 700 000 00 00"
          required
          maxLength={20}
          defaultValue={device?.phone}
        />
      </Field>
      <Field label="Когда зайдёте" htmlFor="checkout-pickup">
        <Select id="checkout-pickup" name="pickupAt" defaultValue="">
          <option value="">Как можно скорее</option>
          {slots.map((slot) => (
            <option key={slot.value} value={slot.value}>
              {slot.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Комментарий" htmlFor="checkout-comment">
        <Textarea
          id="checkout-comment"
          name="comment"
          maxLength={300}
          placeholder="Например: погорячее, без крышки"
        />
      </Field>
      <PaymentMethodPicker value={method} onChange={setMethod} />
      <FormError error={placeOrder.error} />
      {onStale &&
        placeOrder.error instanceof ApiError &&
        placeOrder.error.status === 409 && (
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => {
              placeOrder.reset();
              onStale();
            }}
          >
            Обновить корзину по меню
          </Button>
        )}
      <Button
        type="submit"
        size="lg"
        className="min-h-12"
        disabled={placeOrder.isPending}
      >
        {placeOrder.isPending ? "Оформляем…" : `Оплатить ${formatPrice(total)}`}
      </Button>
    </form>
  );
}
