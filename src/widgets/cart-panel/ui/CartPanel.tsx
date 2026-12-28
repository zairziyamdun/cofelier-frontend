"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { menuKeys, publicMenuQueryOptions } from "@/entities/menu-item";
import {
  cartCount,
  cartTotal,
  repriceCart,
  repriceLine,
  useCart,
  type CartLine,
} from "@/features/cart";
import { CheckoutForm } from "@/features/checkout";
import { site } from "@/shared/config";
import { formatPrice } from "@/shared/lib/format-price";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

import { CartLineRow } from "./CartLineRow";

export function CartPanel({
  onEditLine,
}: {
  onEditLine: (line: CartLine) => void;
}) {
  const cart = useCart();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  // Фото и названия групп — из меню; не загрузилось — корзина работает и так.
  const menu = useQuery(publicMenuQueryOptions());
  const items = new Map(
    menu.data?.flatMap((category) =>
      category.items.map((item) => [item.id, item] as const),
    ),
  );

  // Меню изменилось, пока корзина лежала: берём свежее и пересчитываем строки.
  const refreshFromMenu = async () => {
    await queryClient.invalidateQueries({ queryKey: menuKeys.public() });
    const categories = await queryClient.fetchQuery(publicMenuQueryOptions());
    const { changed, removed } = repriceCart((line) =>
      repriceLine(categories, line),
    );
    setNotice(
      [
        changed.length > 0 && `Цены обновлены: ${changed.join(", ")}.`,
        removed.length > 0 &&
          `Больше нельзя заказать: ${removed.join(", ")} — убрали из корзины.`,
      ]
        .filter(Boolean)
        .join(" ") || "Корзина совпадает с меню — попробуйте ещё раз.",
    );
  };

  if (cart === null) {
    return (
      <div
        role="status"
        aria-label="Загружаем корзину"
        className="h-64 animate-pulse rounded-xl bg-muted"
      />
    );
  }

  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 py-6">
        <p className="text-muted-foreground">
          Здесь пока пусто. Выберите напиток — соберём заказ за минуту.
        </p>
        <Link
          href="/menu"
          className={cn(
            buttonVariants({ size: "lg" }),
            "min-h-12 rounded-full bg-copper px-6 text-base text-charcoal hover:bg-copper/85",
          )}
        >
          Выбрать в меню
        </Link>
      </div>
    );
  }

  const total = cartTotal(cart);

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start md:gap-12">
      <section
        aria-labelledby="cart-lines-title"
        className="flex flex-col gap-4"
      >
        <h2 id="cart-lines-title" className="font-heading text-2xl">
          Что в заказе
        </h2>
        <ul className="flex flex-col gap-8">
          {cart.map((line) => (
            <CartLineRow
              key={line.key}
              line={line}
              item={items.get(line.menuItemId)}
              onEdit={() => onEditLine(line)}
            />
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <Link
            href="/menu"
            className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Plus aria-hidden="true" className="size-4" />
            Добавить ещё
          </Link>
          <p className="text-xl font-semibold">
            <span className="text-sm font-normal text-muted-foreground">
              Итого, {cartCount(cart)} шт.
            </span>{" "}
            {formatPrice(total)}
          </p>
        </div>
      </section>

      <section aria-labelledby="checkout-title" className="flex flex-col gap-4">
        <div>
          <h2 id="checkout-title" className="font-heading text-2xl">
            Самовывоз и оплата
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Заберёте здесь: {site.address}
          </p>
        </div>
        {notice && (
          <p
            role="status"
            className="rounded-xl border border-copper/40 bg-copper/10 p-3 text-sm"
          >
            {notice}
          </p>
        )}
        <CheckoutForm
          lines={cart.map(({ menuItemId, quantity, modifiers }) => ({
            menuItemId,
            quantity,
            modifiers: modifiers.map(({ optionId, quantity: count }) => ({
              optionId,
              quantity: count,
            })),
          }))}
          total={total}
          onStale={() => void refreshFromMenu()}
        />
      </section>
    </div>
  );
}
