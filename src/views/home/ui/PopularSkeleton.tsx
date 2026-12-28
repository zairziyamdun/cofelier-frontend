import { PopularFrame } from "./PopularFrame";

export function PopularSkeleton() {
  return (
    <PopularFrame role="status" aria-label="Загружаем популярные напитки">
      <div className="h-14 w-2/3 max-w-md animate-pulse rounded-xs bg-cream/5 md:h-28" />
      <div className="min-h-52 grow" />
      <div className="h-12 w-3/4 max-w-xs animate-pulse rounded-xs bg-cream/5" />
      <div className="h-12 w-48 animate-pulse rounded-xs bg-cream/5" />
    </PopularFrame>
  );
}
