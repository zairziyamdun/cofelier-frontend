"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { afterHeroScene } from "../lib/hero-scene";
import { whenIdle } from "../lib/when-idle";

const WorkshopScene = dynamic(() => import("./WorkshopScene"), { ssr: false });

// Сцену готовим заранее, но после первой: зерно на первом экране важнее, а
// к моменту, когда гость долистает, и эта уже должна быть собрана.
export function WorkshopSceneLazy() {
  const [start, setStart] = useState(false);

  useEffect(() => {
    const hero = document.querySelector<HTMLElement>("[data-hero]");
    if (!hero) return;
    let cancelIdle: (() => void) | undefined;
    const cancelWait = afterHeroScene(hero, () => {
      cancelIdle = whenIdle(() => setStart(true), 2500);
    });
    return () => {
      cancelWait();
      cancelIdle?.();
    };
  }, []);

  return start ? <WorkshopScene /> : null;
}
