"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { LogoMark } from "@/shared/ui/logo";

import { coverPage } from "../lib/cover-page";
import {
  isHomeOpened,
  isSlowStart,
  loadingFill,
  markLoaded,
  onLoading,
  openHome,
  waitedBefore,
} from "../lib/home-loading";

/** Меньше — прелоадер мелькнёт; дольше ждать гость не должен. */
const SHORTEST = 900;
const LONGEST = 7000;
/** Знак доливается до края, потом темнота тает. Те же числа — в классах. */
const TOP_UP = 450;
const MELT = 700;

type Phase = "loading" | "full" | "opening" | "gone";

// Прелоадер главной: знак наполняется, как чашка, пока грузятся шрифты и 3D.
// Он того же цвета, что и сцена, поэтому не «открывается», а тает. Если JS не
// пришёл, через 8 с его убирает CSS (globals.css); без JS его нет совсем.
export function Preloader() {
  const [phase, setPhase] = useState<Phase>(() =>
    isHomeOpened() ? "gone" : "loading",
  );
  const [fill, setFill] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const covering = phase === "loading" || phase === "full";

  useEffect(() => {
    if (covering && ref.current) return coverPage(ref.current);
  }, [covering]);

  useEffect(() => {
    if (isHomeOpened()) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (callback: () => void, delay: number) =>
      timers.push(setTimeout(callback, delay));

    const started = performance.now();
    let finishing = false;
    const finish = () => {
      if (finishing) return;
      finishing = true;
      setFill(1);
      setPhase("full");
      later(() => {
        setPhase("opening");
        openHome();
      }, TOP_UP);
      later(() => setPhase("gone"), TOP_UP + MELT);
    };
    const update = () => {
      const target = loadingFill(isSlowStart() ? ["fonts"] : undefined);
      if (target < 1) setFill(target);
      else later(finish, Math.max(0, SHORTEST - performance.now() + started));
    };

    const stop = onLoading(update);
    const frame = requestAnimationFrame(update);
    void document.fonts.ready.then(() => markLoaded("fonts"));
    later(finish, Math.max(SHORTEST, LONGEST - waitedBefore()));
    return () => {
      stop();
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
    };
  }, []);

  if (phase === "gone") return null;
  const empty = (1 - fill) * 100;
  const pour = cn(
    "transition-transform ease-linear will-change-transform",
    phase === "loading" ? "duration-[2400ms]" : "duration-450",
  );
  return (
    <div
      ref={ref}
      data-preloader={phase}
      role="status"
      className={cn(
        "dark fixed inset-0 z-100 hidden place-items-center bg-night text-cream transition-opacity duration-700 ease-out scripting:grid",
        phase === "opening" && "pointer-events-none opacity-0",
      )}
    >
      <span className="sr-only">Загружаем страницу</span>
      <span
        aria-hidden="true"
        className={cn(
          "relative block size-28 transition-transform duration-700 ease-out md:size-36",
          phase === "opening" && "motion-safe:-translate-y-3",
        )}
      >
        <LogoMark className="size-full opacity-15" />
        {/* Окно поднимается, знак в нём стоит на месте. Двигаем transform, а
            не обрезку: он идёт плавно, даже когда скрипт занят сборкой 3D. */}
        <span
          className={cn("absolute inset-0 overflow-hidden", pour)}
          style={{ transform: `translateY(${empty}%)` }}
        >
          <span
            className={cn("block size-full", pour)}
            style={{ transform: `translateY(${-empty}%)` }}
          >
            <LogoMark className="size-full" />
          </span>
        </span>
      </span>
    </div>
  );
}
