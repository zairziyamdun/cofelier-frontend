const placeholderCards = Array.from({ length: 8 }, (_, index) => index);

// Повторяет размеры списка: когда меню придёт, страница не дёрнется.
export function MenuListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Загружаем меню"
      className="flex flex-col motion-safe:animate-pulse"
    >
      <div className="flex gap-2 overflow-hidden">
        <div className="h-11 w-28 shrink-0 rounded-full bg-muted/60" />
        <div className="h-11 w-28 shrink-0 rounded-full bg-muted/60" />
        <div className="h-11 w-36 shrink-0 rounded-full bg-muted/60" />
      </div>
      <div className="mt-24 mb-4 h-9 w-56 max-w-full rounded-lg bg-muted/60 md:mb-8 md:h-12" />
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-3 sm:gap-y-10 lg:grid-cols-4">
        {placeholderCards.map((index) => (
          <div
            key={index}
            className="h-28 rounded-lg bg-muted/40 sm:aspect-[3/4] sm:h-auto"
          />
        ))}
      </div>
    </div>
  );
}
