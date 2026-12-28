"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";

import { mountScene } from "../lib/mount-scene";
import { storyMoment } from "../lib/story-moment";
import { WorkshopField } from "../lib/workshop-field";
import { storyLength, workshopRange } from "../lib/workshop-range";

// Без анимаций показываем один кадр: зерно на середине обжарки.
const STILL = 0.56;
// По кадру из каждой части истории: дождь, обжарка, помол, чашка.
const WARM_UP = [0.15, 0.55, 0.85, 1.5, 2.6];

export default function WorkshopScene() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    return mountScene(wrap, {
      create: (canvas, { fogColor, animated, layout }) =>
        new WorkshopField(canvas, fogColor, animated, layout),
      range: workshopRange(wrap),
      still: STILL,
      warmUp: WARM_UP,
      moment: (progress) => storyMoment(progress, storyLength(wrap)),
      empty: 0,
      part: "workshop",
      onReady: () => setReady(true),
    });
  }, []);

  return (
    <div
      ref={wrapRef}
      className={cn(
        "size-full opacity-0 transition-opacity duration-700",
        ready && "opacity-100",
      )}
    />
  );
}
