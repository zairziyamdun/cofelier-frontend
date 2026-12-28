"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import {
  type MenuItem,
  MenuItemBadges,
  usePopularMenu,
} from "@/entities/menu-item";
import { AddToCartButton } from "@/features/cart";
import { formatPrice } from "@/shared/lib/format-price";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";
import { ProductSheet } from "@/widgets/product-sheet";

import { popular } from "../config/content";
import { POPULAR_FETCH_LIMIT, POPULAR_SHOWN } from "../config/popular";

import { DrinkQueue } from "./DrinkQueue";
import { PopularFrame } from "./PopularFrame";
import { PopularSkeleton } from "./PopularSkeleton";

// «Любимое гостей»: один напиток крупно, остальные ждут за ним в луче.
// «+» — как в меню: с добавками по умолчанию; касание по стакану — шторка.
export function PopularShowcase() {
  const { data, isPending, isError } = usePopularMenu(POPULAR_FETCH_LIMIT);
  const items = useMemo(
    () =>
      (data ?? [])
        .filter((item) => item.photos.length > 0)
        .slice(0, POPULAR_SHOWN),
    [data],
  );
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<MenuItem | null>(null);
  const slotRef = useRef<HTMLDivElement>(null);

  if (isPending) return <PopularSkeleton />;
  if (isError || items.length === 0) return <PopularFallback />;

  // Список мог обновиться и стать короче, чем был.
  const index = Math.min(active, items.length - 1);
  const item = items[index];

  return (
    <>
      <PopularFrame className="touch-pan-y select-none">
        {/* Название — позади стакана, как «Мастерская» позади зерна. */}
        <p
          key={`name-${item.id}`}
          className="max-w-[8em] font-heading text-[min(13.2vw,11svh,4.5rem)] leading-[0.98] tracking-tight text-balance motion-safe:animate-in motion-safe:duration-700 motion-safe:fade-in motion-safe:slide-in-from-left-6 md:max-w-[62%] md:text-[min(9vw,17svh,8.5rem)]"
        >
          {item.name}
        </p>

        {/* Место стакана: очередь меряет этот блок и встаёт на его нижний край. */}
        <div
          ref={slotRef}
          aria-hidden="true"
          className="pointer-events-none min-h-52 w-full grow md:absolute md:top-24 md:right-[17%] md:bottom-[19svh] md:min-h-0 md:w-[40%]"
        />
        <DrinkQueue
          items={items}
          active={index}
          slotRef={slotRef}
          onSelect={setActive}
          onOpen={setOpen}
        />

        <div
          aria-live="polite"
          className="relative z-20 flex flex-col gap-4 md:mt-auto md:max-w-[56%] md:gap-6"
        >
          <div
            key={`info-${item.id}`}
            className="flex flex-col gap-3 motion-safe:animate-in motion-safe:duration-700 motion-safe:fade-in"
          >
            <MenuItemBadges
              badges={item.badges.filter((badge) => badge !== "popular")}
              tone="dark"
            />
            <p className="max-w-xs text-base text-pretty text-cream/80 md:text-lg">
              {item.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="flex items-baseline gap-3">
              <span className="text-2xl font-semibold">
                {formatPrice(item.defaultPrice ?? item.price)}
              </span>
              {item.portion && (
                <span className="text-sm text-cream/60">{item.portion}</span>
              )}
            </p>
            <AddToCartButton
              item={item}
              onChoose={() => setOpen(item)}
              className="min-h-12 rounded-xs border-copper bg-copper px-6 text-base text-charcoal hover:bg-cream hover:text-charcoal dark:border-copper dark:bg-copper dark:hover:bg-cream"
            />
          </div>
        </div>

        {items.length > 1 && (
          <ul
            aria-label={popular.listLabel}
            className="relative z-20 -mx-4 flex [scrollbar-width:none] gap-6 overflow-x-auto px-4 md:mx-0 md:gap-10 md:px-0"
          >
            {items.map((drink, position) => (
              <li key={drink.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={position === index}
                  onClick={(event) => {
                    setActive(position);
                    event.currentTarget.scrollIntoView({
                      inline: "center",
                      block: "nearest",
                      behavior: "smooth",
                    });
                  }}
                  className={cn(
                    "min-h-11 text-base whitespace-nowrap transition-colors",
                    position === index
                      ? "text-copper"
                      : "text-cream/60 hover:text-cream",
                  )}
                >
                  {drink.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopularFrame>
      {/* Вне кадра: иначе листание фото в шторке листало бы и напитки. */}
      <ProductSheet item={open} onClose={() => setOpen(null)} />
    </>
  );
}

function PopularFallback() {
  return (
    <PopularFrame>
      <p className="max-w-xl font-heading text-[clamp(1.75rem,4vw,3rem)] leading-tight text-balance">
        {popular.errorText}
      </p>
      <Link
        href={popular.menuCta.href}
        className={cn(
          buttonVariants({ size: "lg" }),
          "min-h-12 self-start rounded-xs bg-copper px-8 text-base text-charcoal hover:bg-cream",
        )}
      >
        {popular.menuCta.label}
        <ArrowRight aria-hidden="true" />
      </Link>
    </PopularFrame>
  );
}
