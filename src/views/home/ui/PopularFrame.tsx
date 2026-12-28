import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

import { popular } from "../config/content";

// Общий кадр витрины для всех состояний: одна высота — подгрузка не сдвигает
// страницу и не сбивает расчёты ScrollTrigger. Сетка та же, что у hero.
export function PopularFrame({
  children,
  className,
  ...props
}: {
  children: ReactNode;
  className?: string;
  role?: "status";
  "aria-label"?: string;
}) {
  return (
    <div
      {...props}
      className={cn(
        "relative mx-auto flex min-h-svh max-w-6xl flex-col gap-4 px-4 pt-30 pb-20 md:gap-6 md:pt-24 md:pb-8",
        className,
      )}
    >
      <div className="relative z-20 flex items-center justify-between gap-4">
        <h2
          id="popular-title"
          className="text-xs tracking-[0.2em] text-copper uppercase md:text-sm"
        >
          {popular.eyebrow}
        </h2>
        <Link
          href={popular.menuCta.href}
          className="group/link inline-flex min-h-11 items-center gap-2 font-medium text-cream hover:text-copper"
        >
          {popular.menuCta.label}
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform group-hover/link:translate-x-1"
          />
        </Link>
      </div>
      {children}
    </div>
  );
}
