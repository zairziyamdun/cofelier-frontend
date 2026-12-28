"use client";

import { useMemo, useRef, useState } from "react";

import {
  type MenuItem,
  MenuItemCard,
  type MenuItemBadge,
  usePublicMenu,
} from "@/entities/menu-item";
import { AddToCartButton } from "@/features/cart";

import {
  filterByBadge,
  presentBadges,
  searchMenu,
} from "../lib/filter-by-badge";
import { useActiveSection, useHeaderHeight } from "../model/use-menu-scroll";
import { MenuFilters } from "./MenuFilters";
import { MenuNav } from "./MenuNav";

// Высота липкой полосы меню: py-2 и кнопки 44 px; плюс запас под заголовок.
const NAV_HEIGHT = 60;
// Первый ряд виден сразу — его фото грузим без ожидания.
const FIRST_ROW = 4;

// onOpenItem — касание по фото или названию: страница открывает шторку товара.
export function MenuList({
  onOpenItem,
}: {
  onOpenItem?: (item: MenuItem) => void;
}) {
  const { data: allCategories } = usePublicMenu();
  const [badge, setBadge] = useState<MenuItemBadge | null>(null);
  const [query, setQuery] = useState("");
  const startRef = useRef<HTMLDivElement>(null);
  const headerHeight = useHeaderHeight();

  const badges = useMemo(() => presentBadges(allCategories), [allCategories]);
  // Метка могла пропасть после обновления меню — тогда показываем всё.
  const activeBadge = badge && badges.includes(badge) ? badge : null;
  const categories = useMemo(
    () => searchMenu(filterByBadge(allCategories, activeBadge), query),
    [allCategories, activeBadge, query],
  );
  const stickyBottom = headerHeight + NAV_HEIGHT;
  const activeSlug = useActiveSection(
    categories.map((category) => category.slug),
    stickyBottom,
  );

  // Искать начинают и с середины меню — показываем находки с начала.
  const search = (text: string) => {
    setQuery(text);
    const start = startRef.current;
    if (start && start.getBoundingClientRect().top < stickyBottom - 8)
      start.scrollIntoView();
  };

  if (allCategories.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
        Меню скоро появится — заходите чуть позже.
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      <MenuFilters badges={badges} active={activeBadge} onChange={setBadge} />
      <MenuNav
        top={headerHeight}
        categories={categories}
        activeSlug={activeSlug}
        query={query}
        onQuery={search}
      />

      <div ref={startRef} style={{ scrollMarginTop: stickyBottom - 8 }} />
      {categories.length === 0 && (
        <p className="py-16 text-center text-muted-foreground">
          Ничего не нашли по запросу «{query.trim()}». Попробуйте короче.
        </p>
      )}

      {categories.map((category, order) => (
        <section
          key={category.id}
          id={category.slug}
          aria-labelledby={`${category.slug}-title`}
          // Переход по разделу не прячет заголовок под шапкой и полосой.
          style={{ scrollMarginTop: stickyBottom - 8 }}
          className="pt-6 pb-4 md:pt-10 md:pb-8"
        >
          <h2
            id={`${category.slug}-title`}
            className="mb-4 font-heading text-3xl tracking-tight md:mb-8 md:text-5xl"
          >
            {category.name}
          </h2>
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-3 sm:gap-y-10 lg:grid-cols-4">
            {category.items.map((item, index) => (
              <MenuItemCard
                key={item.id}
                item={item}
                priority={order === 0 && index < FIRST_ROW}
                onOpen={onOpenItem ? () => onOpenItem(item) : undefined}
                action={
                  <AddToCartButton
                    compact
                    item={item}
                    onChoose={onOpenItem ? () => onOpenItem(item) : undefined}
                  />
                }
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
