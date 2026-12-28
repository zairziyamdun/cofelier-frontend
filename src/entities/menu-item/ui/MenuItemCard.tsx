import type { ReactNode } from "react";

import { formatPrice } from "@/shared/lib/format-price";
import { cn } from "@/shared/lib/utils";

import type { MenuItem } from "../model/types";

import { MenuItemBadges } from "./MenuItemBadges";
import { MenuPhotoImage } from "./MenuPhotoImage";

// На телефоне — строка: фото слева, «+» справа под большим пальцем. С sm —
// напиток стоит в свете, подпись под ним. Рамок нет: позиции разделяет воздух.
// Касание по фото или названию — onOpen (шторка товара); action — слот под
// кнопку из слоя выше: сущность меню не знает о корзине.
export function MenuItemCard({
  item,
  action,
  onOpen,
  priority,
}: {
  item: MenuItem;
  action?: ReactNode;
  onOpen?: () => void;
  priority?: boolean;
}) {
  const photoCount = item.photos.length;

  return (
    <article
      className={cn(
        "group/card relative flex gap-4 sm:flex-col sm:gap-3",
        !item.isAvailable && "opacity-55",
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Подробнее: ${item.name}`}
        className="relative min-h-26 w-18 shrink-0 overflow-hidden rounded-lg drink-glow min-[360px]:w-22 sm:aspect-[4/5] sm:w-full"
      >
        <MenuPhotoImage
          photo={item.photos[0]}
          alt={item.name}
          priority={priority}
          // Строка на телефоне — 88 px; с sm — карточка в 3–4 колонки.
          sizes="(min-width: 1024px) 17rem, (min-width: 640px) 30vw, 5.5rem"
          className="bg-transparent transition-transform duration-500 group-hover/card:scale-[1.03]"
        />
        {photoCount > 1 && (
          <span className="absolute right-1.5 bottom-1.5 rounded-full bg-charcoal/70 px-1.5 text-[0.6875rem] leading-5 text-cream">
            1/{photoCount}
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <MenuItemBadges
          badges={item.badges}
          className="pointer-events-none mb-1 sm:absolute sm:top-0 sm:left-0"
        />
        <button
          type="button"
          onClick={onOpen}
          className="text-left font-heading text-xl leading-snug hover:text-copper"
        >
          {item.name}
        </button>
        {item.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {item.description}
          </p>
        )}
        <div className="mt-auto flex min-h-11 items-center justify-between gap-x-2 pt-1">
          <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
            <span className="font-semibold whitespace-nowrap">
              {hasPaidModifiers(item) && "от "}
              {formatPrice(item.defaultPrice ?? item.price)}
            </span>
            {item.portion && (
              <span className="text-sm whitespace-nowrap text-muted-foreground">
                {item.portion}
              </span>
            )}
          </p>
          {item.isAvailable ? (
            action
          ) : (
            <span className="text-sm text-muted-foreground">Нет в наличии</span>
          )}
        </div>
      </div>
    </article>
  );
}

// Есть платные добавки — цена «от»: с ними выйдет дороже.
function hasPaidModifiers(item: MenuItem): boolean {
  return item.modifierGroups.some((group) =>
    group.options.some((option) => option.priceDelta > 0),
  );
}
