"use client";

import { Minus, Plus, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { MAX_QUANTITY, setQuantity } from "../model/cart-store";

export function QuantityStepper({
  lineKey,
  name,
  quantity,
  compact = false,
  removable = false,
}: {
  // Строка корзины (товар с набором добавок), а не товар целиком.
  lineKey: string;
  name: string;
  quantity: number;
  /** Плотнее и круглее — для строки меню. */
  compact?: boolean;
  /** Корзина: на последней штуке вместо минуса — «убрать». */
  removable?: boolean;
}) {
  const last = removable && quantity === 1;
  return (
    <div className={cn("flex items-center", !compact && "gap-1")}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={cn("size-11", compact && "rounded-full")}
        aria-label={
          last ? `Убрать «${name}» из корзины` : `Убрать одну «${name}»`
        }
        onClick={() => setQuantity(lineKey, quantity - 1)}
      >
        {last ? <Trash2 aria-hidden="true" /> : <Minus aria-hidden="true" />}
      </Button>
      <span
        className={cn(
          "text-center font-medium tabular-nums",
          compact ? "w-6" : "w-8",
        )}
        aria-live="polite"
        aria-label={`${name}: ${quantity} шт.`}
      >
        {quantity}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={cn("size-11", compact && "rounded-full")}
        aria-label={`Добавить ещё «${name}»`}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => setQuantity(lineKey, quantity + 1)}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}
