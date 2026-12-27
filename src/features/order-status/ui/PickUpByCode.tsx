"use client";

import type { FormEvent } from "react";

import { OrderLines } from "@/entities/order";
import { Button } from "@/shared/ui/button";
import { Field, FormError, Input } from "@/shared/ui/input";

import { usePickUpOrder } from "../api/use-pick-up-order";

// Гость называет код — бариста вводит его и видит, что именно отдать.
export function PickUpByCode() {
  const pickUp = usePickUpOrder();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const code = String(new FormData(form).get("code") ?? "");
    pickUp.mutate(code, { onSuccess: () => form.reset() });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-sm flex-col gap-2 rounded-xl border border-border bg-card p-4"
    >
      <Field label="Выдать по коду гостя" htmlFor="pickup-code">
        <div className="flex gap-2">
          <Input
            id="pickup-code"
            name="code"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{4}"
            title="Четыре цифры"
            maxLength={4}
            placeholder="0000"
            required
            className="text-xl tracking-widest tabular-nums"
          />
          <Button
            type="submit"
            className="min-h-11 px-6"
            disabled={pickUp.isPending}
          >
            Выдать
          </Button>
        </div>
      </Field>
      <FormError error={pickUp.error} />
      {pickUp.data && (
        <div role="status" className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Заказ № {pickUp.data.id} выдан</p>
          <OrderLines order={pickUp.data} />
        </div>
      )}
    </form>
  );
}
