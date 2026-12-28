"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";

import { publicMenuQueryOptions } from "@/entities/menu-item";
import { type CartLine, useCart } from "@/features/cart";
import { CartPanel } from "@/widgets/cart-panel";
import { ProductSheet } from "@/widgets/product-sheet";

// Корзина и шторка добавок. Открытая строка — в адресе (?edit=…), как товар в
// меню: «назад» на телефоне закрывает шторку, а не уводит из корзины.
export function CartScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const editKey = useSearchParams().get("edit");
  const cart = useCart();
  const { data: categories } = useQuery(publicMenuQueryOptions());
  // Сохранение меняет ключ строки, и окно закрывается дважды: само и по
  // кнопке. Шаг назад должен быть один.
  const step = useRef<"open" | "closing" | null>(null);

  const line = cart?.find((candidate) => candidate.key === editKey);
  const item = line
    ? categories
        ?.flatMap((category) => category.items)
        .find((candidate) => candidate.id === line.menuItemId)
    : undefined;

  const open = (next: CartLine) => {
    step.current = "open";
    router.push(`${pathname}?edit=${encodeURIComponent(next.key)}`, {
      scroll: false,
    });
  };

  const close = () => {
    if (!editKey || step.current === "closing") return;
    if (step.current === "open") {
      step.current = "closing";
      router.back();
    } else {
      router.replace(pathname, { scroll: false });
    }
  };

  return (
    <>
      <CartPanel onEditLine={open} />
      <ProductSheet item={item ?? null} line={line} onClose={close} />
    </>
  );
}
