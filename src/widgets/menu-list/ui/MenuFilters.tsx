"use client";

import { X } from "lucide-react";

import { BADGE_LABELS, type MenuItemBadge } from "@/entities/menu-item";
import { cn } from "@/shared/lib/utils";

// Подборки по меткам над меню. Не липнут: их выбирают один раз, в начале.
export function MenuFilters({
  badges,
  active,
  onChange,
}: {
  badges: MenuItemBadge[];
  active: MenuItemBadge | null;
  onChange: (badge: MenuItemBadge | null) => void;
}) {
  if (badges.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Подборки"
      className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto row-fade px-4 pr-12"
    >
      {badges.map((badge) => {
        const pressed = badge === active;
        return (
          <button
            key={badge}
            type="button"
            aria-pressed={pressed}
            // Повторное касание снимает подборку — отдельная «Всё меню» не нужна.
            onClick={() => onChange(pressed ? null : badge)}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap transition-colors",
              pressed
                ? "border-copper bg-copper text-charcoal"
                : "border-border hover:border-copper",
            )}
          >
            {BADGE_LABELS[badge]}
            {pressed && <X aria-hidden="true" className="size-4" />}
          </button>
        );
      })}
    </div>
  );
}
