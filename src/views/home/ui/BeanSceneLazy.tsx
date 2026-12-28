"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";

import { markHeroSceneReady } from "../lib/hero-scene";
import { whenIdle } from "../lib/when-idle";

// Three.js (~150 КБ gzip) грузится отдельным чанком только в браузере. Текст
// hero его не ждёт: он анимируется в CSS, и сборка сцены его не тормозит.
const BeanScene = dynamic(() => import("./BeanScene"), { ssr: false });

export function BeanSceneLazy() {
  const ref = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    return whenIdle(() => setStart(true), 200);
  }, []);

  const onReady = () => {
    setReady(true);
    const hero = ref.current?.closest<HTMLElement>("[data-hero]");
    if (hero) markHeroSceneReady(hero);
  };

  return (
    <>
      {/* Скелетон зерна: мягкое медное свечение там, где оно появится,
          пока сцена грузится и собирается. */}
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-[66%] left-[62%] size-[72vw] max-w-[28rem] -translate-1/2 transition-opacity duration-[1600ms] md:top-1/2 md:left-[70%] md:size-[34vw] md:max-w-[32rem]",
          ready && "opacity-0",
        )}
      >
        <div className="size-full rounded-full bg-radial from-copper/25 via-copper/5 to-transparent to-70% motion-safe:animate-[bean-skeleton_2.4s_ease-in-out_infinite]" />
      </div>
      {start && (
        <div className="absolute inset-0 z-10">
          <BeanScene onReady={onReady} />
        </div>
      )}
    </>
  );
}
