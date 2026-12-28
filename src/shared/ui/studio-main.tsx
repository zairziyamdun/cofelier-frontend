import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

// Тёмная студия для страниц заказа: фон и свет — как на главной, поэтому путь
// от первого экрана до кода выдачи идёт без скачков. По data-studio темнеют
// шапка и подвал (globals.css); "page" — шапка на телефоне уезжает.
export function StudioMain({
  children,
  className,
}: {
  children: ReactNode;
  /** Ширина колонки с содержимым. */
  className?: string;
}) {
  return (
    <main
      data-studio="page"
      className="dark relative isolate -mt-[calc(6.5rem+1px)] flex-1 overflow-x-clip bg-background text-foreground sm:-mt-[calc(4rem+1px)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none sticky top-0 -z-10 -mb-[100lvh] h-lvh overflow-hidden"
      >
        <div className="absolute inset-0 studio-dark" />
        <div className="light-beam absolute inset-0 opacity-60" />
      </div>
      <div
        className={cn(
          "mx-auto w-full max-w-6xl px-4 pt-30 pb-16 sm:pt-24 md:pb-24",
          className,
        )}
      >
        {children}
      </div>
    </main>
  );
}
