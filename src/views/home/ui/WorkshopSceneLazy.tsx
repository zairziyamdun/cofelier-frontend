"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { afterHeroIntro } from "../lib/hero-intro";
import { isHomeOpened, isSlowStart } from "../lib/home-loading";
import { whenIdle } from "../lib/when-idle";

const WorkshopScene = dynamic(() => import("./WorkshopScene"), { ssr: false });

// Сцену готовим заранее, но после первого экрана: к моменту, когда гость
// долистает, зерно уже должно быть собрано.
export function WorkshopSceneLazy() {
  const [start, setStart] = useState(false);

  useEffect(() => {
    const hero = document.querySelector<HTMLElement>("[data-hero]");
    if (!hero) return;
    // Под прелоадером — вместе с первой сценой: шейдеры обеих видеокарта
    // собирает параллельно, и ждать приходится один раз, а не два.
    if (!isHomeOpened() && !isSlowStart()) {
      const timer = setTimeout(() => setStart(true));
      return () => clearTimeout(timer);
    }
    let cancelIdle: (() => void) | undefined;
    const cancelWait = afterHeroIntro(hero, () => {
      cancelIdle = whenIdle(() => setStart(true), 2500);
    });
    return () => {
      cancelWait();
      cancelIdle?.();
    };
  }, []);

  return start ? <WorkshopScene /> : null;
}
