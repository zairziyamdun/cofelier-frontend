import Image from "next/image";
import Link from "next/link";

import { site } from "@/shared/config";
import { beanHalf } from "@/shared/images";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";
import { StudioMain } from "@/shared/ui/studio-main";

import { craft, facts, intro } from "../config/content";

export function AboutPage() {
  return (
    <StudioMain>
      {/* Зерно позади заголовка: наполовину сырое, наполовину обжаренное. */}
      <section className="relative isolate md:flex md:min-h-[70svh] md:items-center">
        <Image
          src={beanHalf}
          alt=""
          priority
          sizes="(min-width: 768px) 36rem, 75vw"
          className="ml-auto w-3/4 max-w-xs md:absolute md:right-0 md:-z-10 md:w-1/2 md:max-w-xl"
        />
        <div className="-mt-12 md:mt-0 md:max-w-2xl">
          <h1 className="font-heading text-5xl leading-[0.98] tracking-tight text-balance md:text-7xl">
            Кофейня со своей обжаркой
          </h1>
          <p className="mt-5 max-w-md text-lg text-pretty text-foreground/80">
            {intro}
          </p>
        </div>
      </section>

      <section aria-labelledby="craft-title" className="mt-20 md:mt-28">
        <h2 id="craft-title" className="sr-only">
          Как мы работаем
        </h2>
        <ol className="flex flex-col gap-16 md:gap-24">
          {craft.map((step, index) => (
            <li
              key={step.title}
              className={cn(
                "flex flex-col gap-5 md:flex-row md:items-center md:gap-16",
                index % 2 === 1 && "md:flex-row-reverse",
              )}
            >
              <div className="flex justify-center md:w-1/2">
                <Image
                  src={step.image}
                  alt=""
                  sizes="(min-width: 768px) 24rem, 60vw"
                  className="w-3/5 max-w-sm md:w-4/5"
                />
              </div>
              <div className="md:w-1/2">
                <h3 className="font-heading text-4xl md:text-6xl">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-md text-lg text-pretty text-foreground/80">
                  {step.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <dl
        aria-label="Cofelier в цифрах"
        className="mt-20 grid gap-6 sm:grid-cols-3 md:mt-28"
      >
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col-reverse justify-end">
            <dt className="mt-1 max-w-56 text-muted-foreground">
              {fact.label}
            </dt>
            <dd className="font-heading text-4xl text-copper lining-nums md:text-5xl">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-20 md:mt-28">
        <h2 className="font-heading text-4xl md:text-6xl">Попробуйте сами</h2>
        <p className="mt-3 text-lg text-foreground/80">
          Ждём вас: {site.city}, {site.address}.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/menu"
            className={cn(
              buttonVariants({ variant: "copper", size: "lg" }),
              "px-6",
            )}
          >
            Выбрать в меню
          </Link>
          <Link
            href="/contacts"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "min-h-12 rounded-full px-6 text-base",
            )}
          >
            Как добраться
          </Link>
        </div>
      </section>
    </StudioMain>
  );
}
