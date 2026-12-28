import Link from "next/link";

import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

import { hero } from "../config/content";

import { BeanSceneLazy } from "./BeanSceneLazy";

const actionClass =
  "min-h-12 rounded-xs px-6 text-base font-medium tracking-wide md:px-8";

// Первый экран собран слоями: первая строка — позади, холст
// с зёрнами (z-10) — посередине, вторая строка и кнопки (z-20) — впереди.
// У обёрток нет своего z-index и transform, иначе слои слиплись бы в один.
// Верхний отступ — под прозрачную шапку, которая лежит поверх сцены.
export function HeroSection() {
  return (
    <section
      data-hero
      data-at-top
      aria-labelledby="hero-title"
      className="relative"
    >
      {/* Кадр прилипает к экрану, пока камера проходит сквозь зерно. */}
      <div className="sticky top-0 isolate flex min-h-svh flex-col overflow-clip pt-26 sm:pt-16">
        <BeanSceneLazy />

        <div className="mx-auto flex w-full max-w-6xl grow flex-col px-4 pt-6 pb-24 md:pt-[9svh] md:pb-[9svh]">
          <div data-hero-exit>
            <p
              data-hero-fade
              className="hero-hidden text-xs tracking-[0.08em] text-copper uppercase min-[360px]:tracking-[0.2em] md:text-sm"
            >
              {hero.eyebrow}
            </p>
          </div>
          <h1
            id="hero-title"
            data-hero-title
            className="hero-hidden mt-3 font-heading text-[min(14.2vw,23svh,12.5rem)] leading-[0.95] tracking-tight md:mt-5 md:text-[min(13.4vw,23svh,12.5rem)]"
          >
            <span
              data-hero-line
              data-hero-exit
              className="-mb-[0.2em] block pb-[0.2em] whitespace-nowrap"
            >
              {hero.title.before}
            </span>{" "}
            <span
              data-hero-line
              data-hero-exit
              className="relative z-20 block text-[0.86em] whitespace-nowrap md:mt-[0.1em] md:text-[0.62em]"
            >
              <em className="text-copper italic">{hero.title.accent}</em>{" "}
              {hero.title.after}
            </span>
          </h1>

          <div
            data-hero-exit
            className="relative z-20 mt-auto flex flex-col gap-6 pt-[14svh] md:gap-8 md:pt-6"
          >
            <p
              data-hero-fade
              className="hero-hidden max-w-sm text-base text-cream/80 md:text-lg"
            >
              {hero.lead}
            </p>
            <div
              data-hero-fade
              className="hero-hidden flex flex-wrap items-center gap-x-3 gap-y-1"
            >
              <Link
                href={hero.primaryCta.href}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  actionClass,
                  "bg-copper text-charcoal hover:bg-cream",
                )}
              >
                {hero.primaryCta.label}
              </Link>
              <Link
                href={hero.secondaryCta.href}
                className={cn(
                  buttonVariants({ size: "lg", variant: "link" }),
                  actionClass,
                  "px-3 text-cream underline decoration-copper decoration-1 underline-offset-8 hover:decoration-cream md:px-5",
                )}
              >
                {hero.secondaryCta.label}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
