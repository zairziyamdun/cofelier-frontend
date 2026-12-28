"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { useGSAP } from "@/shared/lib/gsap";

import { setupHomeMotion } from "../lib/home-motion";

// Клиентская оболочка главной: секции рендерятся на сервере,
// а здесь на них навешиваются анимации; useGSAP сам всё снимает при уходе.
export function HomeMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (ref.current) setupHomeMotion(ref.current);
    },
    { scope: ref },
  );

  // Шапка прозрачна, только пока страница в самом верху: дальше под ней
  // едет текст, и пункты меню перестали бы читаться.
  useEffect(() => {
    const hero = ref.current?.querySelector("[data-hero]");
    const top = topRef.current;
    if (!hero || !top) return;
    const observer = new IntersectionObserver(([entry]) =>
      hero.toggleAttribute("data-at-top", entry.isIntersecting),
    );
    observer.observe(top);
    return () => observer.disconnect();
  }, []);

  return (
    // dark: вся главная — одна тёмная студия, токены shadcn берутся тёмные.
    <main
      ref={ref}
      data-studio
      data-world="waiting"
      className="dark relative isolate -mt-[calc(6.5rem+1px)] flex-1 bg-background text-foreground sm:-mt-[calc(4rem+1px)]"
    >
      {/* Общий фон: темнота и один луч на всю страницу. Прилипает к экрану,
          секции над ним прозрачные — между ними нет швов. Внизу
          он заходит и под подвал (globals.css). */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky top-0 -z-10 -mb-[100lvh] h-lvh overflow-hidden"
      >
        <div className="absolute inset-0 studio-dark" />
        <div data-studio-beam className="light-beam absolute inset-0" />
        <div className="absolute inset-0 grain" />
      </div>
      <div
        ref={topRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 h-6 w-px"
      />
      {children}
    </main>
  );
}
