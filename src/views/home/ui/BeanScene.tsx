"use client";

import { useEffect, useRef, useState } from "react";

import { MOTION_OK, ScrollTrigger } from "@/shared/lib/gsap";
import { cn } from "@/shared/lib/utils";

import { BeanField } from "../lib/bean-field";
import { heroPassage } from "../lib/hero-passage";

type NetworkInformation = { saveData?: boolean };

// Холст с зёрнами на всю площадь hero. Лежит между строками заголовка
// (z-10 у обёртки в BeanSceneLazy): первая за зерном, вторая перед ним. Чисто декоративный: без WebGL,
// в режиме экономии трафика или при ошибке загрузки hero остаётся без 3D.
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

    const connection = (navigator as { connection?: NetworkInformation })
      .connection;
    if (connection?.saveData) return;

    const motion = window.matchMedia(MOTION_OK).matches;
    const wide = window.matchMedia("(min-width: 768px)").matches;

    // Холст создаём на каждый запуск эффекта: после dispose его WebGL-контекст
    // потерян навсегда, и повторный монтаж (StrictMode) на том же холсте не рисует.
    const canvas = document.createElement("canvas");
    canvas.className = "block size-full";
    wrap.append(canvas);

    // Вертикальный планшет — тот же кадр, что на телефоне: сбоку зерну тесно.
    const landscape = window.matchMedia("(min-aspect-ratio: 1/1)").matches;

    let field: BeanField;
    try {
      field = new BeanField(canvas, {
        layout: wide && landscape ? "side" : "center",
        fogColor: getComputedStyle(wrap).getPropertyValue("--night").trim(),
      });
    } catch {
      canvas.remove();
      return;
    }
    field.setAnimated(motion);

    const resize = () => field.resize(wrap.clientWidth, wrap.clientHeight);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(wrap);
    resize();

    // Рисуем, только пока hero на экране, проход не закончен и вкладка активна.
    let inView = true;
    let passed = false;
    const sync = () => {
      if (inView && !passed && !document.hidden) field.start();
      else field.stop();
    };
    const viewObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    viewObserver.observe(wrap);
    document.addEventListener("visibilitychange", sync);

    const onPointer = (event: PointerEvent) =>
      field.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    if (motion)
      window.addEventListener("pointermove", onPointer, { passive: true });

    const trigger = motion
      ? ScrollTrigger.create({
          ...heroPassage(wrap),
          onUpdate: ({ progress }) => {
            field.setScroll(progress);
            passed = progress === 1;
            // К концу прохода остатки зёрен тают и не заслоняют напитки.
            canvas.style.opacity = String(Math.min(1, (1 - progress) / 0.15));
            sync();
          },
        })
      : undefined;

    let cancelled = false;
    field
      .load()
      .then(() => {
        if (cancelled) return;
        resize();
        sync();
        setReady(true);
        onReadyRef.current?.();
      })
      // Сцена — украшение: без неё hero просто остаётся с градиентом.
      .catch(() => undefined);

    return () => {
      cancelled = true;
      trigger?.kill();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", sync);
      viewObserver.disconnect();
      resizeObserver.disconnect();
      field.dispose();
      canvas.remove();
    };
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
