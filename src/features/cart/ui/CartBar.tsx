"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { formatPrice } from "@/shared/lib/format-price";
import { cn } from "@/shared/lib/utils";

import { cartCount, cartTotal, useCart } from "../model/cart-store";

// Там, где корзина уже на экране или мешала бы (вход), полоса не нужна.
const HIDDEN_ON = ["/cart", "/order", "/pay", "/login", "/register"];

function positions(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} позиция`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} позиции`;
  }
  return `${count} позиций`;
}

// Корзина внизу экрана: от любого места сайта — одно касание до оформления.
// На телефоне — полоса; на главной и на широком экране — небольшая плашка
// в правом углу, чтобы не спорить с главной кнопкой страницы.
// sticky, а не fixed: в конце страницы встаёт над подвалом и
// ничего не закрывает.
export function CartBar() {
  const cart = useCart();
  const pathname = usePathname();
  if (!cart || cart.length === 0) return null;
  if (HIDDEN_ON.some((path) => pathname.startsWith(path))) return null;

  const compact = pathname === "/";

  return (
    <div className="pointer-events-none sticky bottom-0 z-40 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <Link
        href="/cart"
        aria-label={`Оформить: ${positions(cartCount(cart))}, ${formatPrice(cartTotal(cart))}`}
        className={cn(
          "pointer-events-auto flex min-h-12 items-center gap-3 shadow-[0_12px_32px_-12px] shadow-charcoal/60 transition-colors",
          "md:mr-0 md:ml-auto md:w-fit md:rounded-xs md:border md:border-cream/15 md:bg-charcoal md:px-4 md:text-cream md:hover:border-copper",
          compact
            ? "ml-auto w-fit rounded-xs border border-cream/15 bg-charcoal px-4 text-cream"
            : "mx-auto max-w-lg justify-between rounded-full bg-copper px-5 text-charcoal hover:bg-copper/90",
        )}
      >
        <span
          className={cn("text-sm font-medium md:hidden", compact && "hidden")}
        >
          {positions(cartCount(cart))} · {formatPrice(cartTotal(cart))}
        </span>
        <span
          className={cn(
            "items-center gap-2 text-sm font-medium tabular-nums md:flex",
            compact ? "flex" : "hidden",
          )}
        >
          <ShoppingBag aria-hidden="true" className="size-4 text-copper" />
          {cartCount(cart)} · {formatPrice(cartTotal(cart))}
        </span>
        <span className="flex items-center gap-1 font-semibold">
          <span className={cn("md:hidden", compact && "hidden")}>Оформить</span>
          <ArrowRight aria-hidden="true" className="size-4" />
        </span>
      </Link>
    </div>
  );
}
