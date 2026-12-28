import Link from "next/link";

import { site } from "@/shared/config";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

import { order } from "../config/content";

// «Ваша чашка»: последний кадр той же сцены. Чашку рисует холст «Мастерской»
// (lib/workshop-field) — справа, а на вертикальном экране в промежутке под заголовком.
// Шаги загораются, пока она наполняется (lib/home-motion).
export function OrderSection() {
  return (
    <section
      data-order
      aria-labelledby="order-title"
      className="pointer-events-auto relative flex min-h-svh"
    >
      <div
        data-order-body
        className="mx-auto flex min-h-svh w-full max-w-6xl flex-col px-4 pt-30 pb-10 sm:pt-20 wide:justify-center wide:pt-20 wide:pb-0"
      >
        <p
          data-order-part
          className="text-xs tracking-[0.2em] text-copper uppercase md:text-sm"
        >
          {order.eyebrow}
        </p>
        <h2
          id="order-title"
          data-order-part
          className="mt-3 font-heading text-[min(10.4vw,12svh)] leading-[0.95] tracking-tight md:mt-5 wide:max-w-[7em] wide:text-[min(8vw,14svh,6.5rem)]"
        >
          {order.title}
        </h2>

        <div className="mt-auto flex max-w-md flex-col pt-[30svh] wide:mt-0 wide:pt-[4svh] [@media(max-height:480px)]:pt-3">
          <ol
            data-order-part
            className="relative flex flex-col gap-3 md:gap-4 [@media(max-height:480px)]:gap-1"
          >
            {/* Линия шагов прибывает вместе с кофе в чашке. */}
            <span
              aria-hidden="true"
              className="absolute inset-y-2 left-0 w-px bg-cream/15"
            >
              <span
                data-order-line
                className="block size-full origin-top bg-copper"
              />
            </span>
            {order.steps.map((step, index) => (
              <li
                key={step}
                data-order-step
                className="flex items-baseline gap-4 pl-5"
              >
                <span className="w-4 shrink-0 font-heading text-xl text-copper lining-nums md:text-2xl">
                  {index + 1}
                </span>
                <span className="text-base text-pretty md:text-lg">{step}</span>
              </li>
            ))}
          </ol>

          <div
            data-order-part
            className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 wide:mt-[4svh] [@media(max-height:480px)]:mt-3"
          >
            <span data-magnetic className="inline-block">
              <Link
                href={order.cta.href}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-12 rounded-xs bg-copper px-8 text-base text-charcoal hover:bg-cream",
                )}
              >
                {order.cta.label}
              </Link>
            </span>
            <Link
              href={order.visit.href}
              className="group flex min-h-11 items-center"
            >
              <span className="border-b border-copper pb-0.5 transition-colors group-hover:text-copper">
                {site.address}
              </span>
            </Link>
          </div>
          <p data-order-part className="mt-3 text-sm text-cream/60">
            {order.text}
          </p>
        </div>
      </div>
    </section>
  );
}
