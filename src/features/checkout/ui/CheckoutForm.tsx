"use client";

import { MessageSquarePlus } from "lucide-react";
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
import { Field, FormError, Input, Textarea } from "@/shared/ui/input";

import { usePlaceOrder } from "../api/use-place-order";
import { formatPhone } from "../lib/phone";
import { pickupSlots } from "../lib/pickup-slots";
import { PickupPicker } from "./PickupPicker";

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
  const [chosen, setMethod] = useState<PaymentMethod | null>(null);
  const method = chosen ?? device?.method ?? "kaspi";
  const [commenting, setCommenting] = useState(false);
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
      className="flex flex-col gap-5 rounded-2xl bg-card p-4 pb-0 sm:p-6 sm:pb-0"
    >
      <Field
        label="Телефон"
        htmlFor="checkout-phone"
        hint="Позвоним, только если что-то не так."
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
          defaultValue={device?.phone && formatPhone(device.phone)}
          onFocus={({ currentTarget: field }) => {
            if (!field.value) field.value = "+7 ";
          }}
          onBlur={({ currentTarget: field }) => {
            field.value = field.value.trim() === "+7" ? "" : field.value;
          }}
          onChange={({ currentTarget: field }) => {
            // Правят в середине — не трогаем, иначе курсор прыгнет в конец.
            if (field.selectionStart === field.value.length)
              field.value = formatPhone(field.value);
          }}
        />
      </Field>
      <PickupPicker slots={slots} />
      <PaymentMethodPicker value={method} onChange={setMethod} />
      {commenting ? (
        <Field label="Комментарий" htmlFor="checkout-comment">
          <Textarea
            id="checkout-comment"
            name="comment"
            autoFocus
            maxLength={300}
            placeholder="Например: погорячее, без крышки"
            className="min-h-20"
          />
        </Field>
      ) : (
        <button
          type="button"
          onClick={() => setCommenting(true)}
          className="-my-2 flex min-h-11 items-center gap-2 self-start text-sm text-muted-foreground hover:text-foreground"
        >
          <MessageSquarePlus aria-hidden="true" className="size-4" />
          Добавить комментарий
        </button>
      )}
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
      {/* Липкая: сумма и оплата видны, пока гость заполняет форму. */}
      <div className="sticky bottom-0 -mx-4 rounded-b-2xl bg-card px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 sm:pb-6">
        <Button
          type="submit"
          size="lg"
          className="min-h-12 w-full rounded-full bg-copper text-base text-charcoal hover:bg-copper/85"
          disabled={placeOrder.isPending}
        >
          {placeOrder.isPending
            ? "Оформляем…"
            : `Оплатить ${formatPrice(total)}`}
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          После оплаты покажем код — назовите его бариста.
        </p>
      </div>
    </form>
  );
}
