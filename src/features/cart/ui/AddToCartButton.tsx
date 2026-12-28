"use client";

import { Plus, SlidersHorizontal } from "lucide-react";

import {
  defaultSelection,
  type MenuItem,
  selectedModifiers,
} from "@/entities/menu-item";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { addToCart, lineKey, useCart } from "../model/cart-store";
import { QuantityStepper } from "./QuantityStepper";

type AddToCartButtonProps = {
  item: MenuItem;
  // Обязательный выбор без варианта по умолчанию: «+» не может решить за гостя —
  // кнопка «Выбрать» открывает шторку товара.
  onChoose?: () => void;
  className?: string;
  // Круглый «+» без подписи — для списка, где кнопок много.
  compact?: boolean;
  // Подпись кнопки; по умолчанию — «В корзину».
  label?: string;
};

// «+» в меню: товар с добавками по умолчанию одним касанием. Пока такой строки
// нет в корзине — кнопка, потом — счётчик именно этой строки.
export function AddToCartButton({
  item,
  onChoose,
  className,
  compact = false,
  label = "В корзину",
}: AddToCartButtonProps) {
  const cart = useCart();
  const look = cn(
    compact
      ? "relative size-11 rounded-full border-copper/60 bg-transparent p-0 text-copper hover:bg-copper hover:text-charcoal dark:border-copper/60 dark:bg-transparent dark:hover:bg-copper [&_svg]:size-5"
      : "min-h-11 px-4",
    className,
  );

  // Этот же товар с другими добавками: счётчика строки нет, но гость должен
  // видеть, что напиток уже в корзине.
  const inCart = (cart ?? [])
    .filter((candidate) => candidate.menuItemId === item.id)
    .reduce((sum, candidate) => sum + candidate.quantity, 0);
  const mark = compact && inCart > 0 && (
    <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-copper px-1 text-xs font-semibold text-charcoal tabular-nums">
      {inCart}
    </span>
  );

  if (item.defaultPrice === null) {
    return (
      <Button
        type="button"
        variant="outline"
        className={look}
        aria-label={`Выбрать добавки для «${item.name}»${inCart ? `, в корзине ${inCart}` : ""}`}
        disabled={!onChoose}
        onClick={onChoose}
      >
        <SlidersHorizontal aria-hidden="true" />
        {!compact && "Выбрать"}
        {mark}
      </Button>
    );
  }

  const modifiers = selectedModifiers(item, defaultSelection(item));
  const key = lineKey(item.id, modifiers);
  const line = cart?.find((candidate) => candidate.key === key);

  if (line) {
    return (
      <QuantityStepper
        lineKey={key}
        name={item.name}
        quantity={line.quantity}
        compact={compact}
      />
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      className={look}
      aria-label={`Добавить «${item.name}» в корзину${inCart ? `, уже ${inCart}` : ""}`}
      // До загрузки корзины кнопка видна, но неактивна: нет мигания на гидратации.
      disabled={cart === null}
      onClick={() =>
        addToCart({
          menuItemId: item.id,
          name: item.name,
          price: item.defaultPrice ?? item.price,
          modifiers,
        })
      }
    >
      <Plus aria-hidden="true" />
      {!compact && label}
      {mark}
    </Button>
  );
}
