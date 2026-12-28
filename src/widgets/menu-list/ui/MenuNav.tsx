"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { MenuCategory } from "@/entities/menu-item";
import { cn } from "@/shared/lib/utils";

function scrollToSection(slug: string) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document
    .getElementById(slug)
    ?.scrollIntoView({ behavior: calm ? "instant" : "smooth" });
}

// Липкая полоса меню: поиск и разделы, один ряд. Подборки — выше, в
// MenuFilters: здесь они вытесняли разделы за край телефона.
export function MenuNav({
  top,
  categories,
  activeSlug,
  query,
  onQuery,
}: {
  top: number;
  categories: MenuCategory[];
  activeSlug: string | null;
  query: string;
  onQuery: (query: string) => void;
}) {
  const [searching, setSearching] = useState(query !== "");
  const barRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLElement>(null);

  // Подложка нужна, только когда полоса прилипла: метка стоит прямо над ней.
  useEffect(() => {
    const bar = barRef.current;
    const mark = bar?.previousElementSibling;
    if (!bar || !mark) return;
    const observer = new IntersectionObserver(
      ([entry]) => bar.toggleAttribute("data-stuck", !entry.isIntersecting),
      { rootMargin: `-${Math.round(top)}px 0px 0px` },
    );
    observer.observe(mark);
    return () => observer.disconnect();
  }, [top]);

  // Активный раздел всегда виден в полосе: прокручиваем саму полосу, не
  // страницу. У первого раздела полоса — в самом начале.
  const firstSlug = categories[0]?.slug;
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    if (activeSlug === firstSlug) {
      row.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    const chip = row.querySelector<HTMLElement>(
      `[data-slug="${activeSlug ?? ""}"]`,
    );
    if (!chip) return;
    const start = chip.offsetLeft - row.offsetLeft;
    const end = start + chip.offsetWidth;
    const margin = 48;
    if (start < row.scrollLeft + margin) {
      row.scrollTo({ left: start - margin, behavior: "smooth" });
    } else if (end > row.scrollLeft + row.clientWidth - margin) {
      row.scrollTo({
        left: end - row.clientWidth + margin,
        behavior: "smooth",
      });
    }
  }, [activeSlug, firstSlug]);

  return (
    <>
      <div aria-hidden="true" className="h-px" />
      <div
        ref={barRef}
        style={{ top }}
        className="menu-bar sticky z-[5] -mx-4 px-4 py-2"
      >
        {searching ? (
          <div className="flex items-center gap-2">
            <Search
              aria-hidden="true"
              className="size-5 shrink-0 text-muted-foreground"
            />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(event) => onQuery(event.currentTarget.value)}
              placeholder="Найти в меню"
              aria-label="Найти в меню"
              className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              aria-label="Закрыть поиск"
              onClick={() => {
                onQuery("");
                setSearching(false);
              }}
              className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted"
            >
              <X aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Поиск по меню"
              onClick={() => setSearching(true)}
              className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full hover:text-copper"
            >
              <Search aria-hidden="true" className="size-5" />
            </button>
            <nav
              ref={rowRef}
              aria-label="Разделы меню"
              className="-mr-4 flex [scrollbar-width:none] gap-5 overflow-x-auto row-fade pr-12 md:gap-8"
            >
              {categories.map((category) => {
                const current = category.slug === activeSlug;
                return (
                  <a
                    key={category.id}
                    href={`#${category.slug}`}
                    data-slug={category.slug}
                    // Без записи в историю: Next о ней не знает, и «назад» после
                    // неё не закрывал бы шторку товара.
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToSection(category.slug);
                    }}
                    aria-current={current ? "location" : undefined}
                    className={cn(
                      "relative flex min-h-11 shrink-0 items-center whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:bg-copper after:transition-transform",
                      current
                        ? "text-foreground"
                        : "text-muted-foreground after:scale-x-0 hover:text-foreground",
                    )}
                  >
                    {category.name}
                  </a>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    </>
  );
}
