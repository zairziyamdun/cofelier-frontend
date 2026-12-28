"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";

import { BeanField } from "../lib/bean-field";
import { heroPassage } from "../lib/hero-passage";
import { mountScene } from "../lib/mount-scene";

// Холст с зёрнами на всю площадь hero, между строками заголовка (z-10 — у
// обёртки в BeanSceneLazy): первая строка за зерном, вторая перед ним.
export default function BeanScene({ onReady }: { onReady?: () => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  // Через ref: смена колбэка у родителя не должна пересоздавать WebGL-сцену.
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    return mountScene(wrap, {
      create: (canvas, { fogColor, animated, layout }) =>
        new BeanField(canvas, fogColor, animated, layout),
      range: heroPassage(wrap),
      empty: 1,
      // К концу прохода остатки зёрен тают и не заслоняют напитки.
      onProgress: (progress, canvas) => {
        canvas.style.opacity = String(Math.min(1, (1 - progress) / 0.15));
      },
      part: "hero",
      onReady: () => {
        setReady(true);
        onReadyRef.current?.();
      },
    });
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[1600ms] ease-out motion-reduce:fade-bottom",
        ready && "opacity-100",
      )}
    />
  );
}
