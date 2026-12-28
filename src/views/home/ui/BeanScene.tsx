"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/shared/lib/utils";

import { BeanField } from "../lib/bean-field";
import { heroPassage } from "../lib/hero-passage";
import { mountScene } from "../lib/mount-scene";
import { useSide } from "../lib/use-side";

// Холст с зёрнами на всю площадь hero, между строками заголовка (z-10 — у
// обёртки в BeanSceneLazy): первая строка за зерном, вторая перед ним.
// На телефоне холст встаёт на место картинки (BeanStill) в тот же кадр:
// перекрёстное проявление удвоило бы полупрозрачные зёрна.
export default function BeanScene({
  ready,
  onReady,
}: {
  ready: boolean;
  onReady: (ready: boolean) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const side = useSide();
  // Через ref: смена колбэка у родителя не должна пересоздавать WebGL-сцену.
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const clean = mountScene(wrap, {
      create: (canvas, { fogColor, animated, layout, light }) =>
        new BeanField(canvas, fogColor, animated, layout, light),
      side,
      range: heroPassage(wrap),
      empty: 1,
      // К концу прохода остатки зёрен тают и не заслоняют напитки.
      onProgress: (progress, canvas) => {
        canvas.style.opacity = String(Math.min(1, (1 - progress) / 0.15));
      },
      onReady: () => onReadyRef.current(true),
    });
    // Повернули телефон — у кадра другая расстановка, собираем его заново.
    return () => {
      onReadyRef.current(false);
      clean?.();
    };
  }, [side]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 opacity-0 ease-out motion-reduce:fade-bottom pointer-fine:transition-opacity pointer-fine:duration-[1600ms]",
        ready && "opacity-100",
      )}
    />
  );
}
