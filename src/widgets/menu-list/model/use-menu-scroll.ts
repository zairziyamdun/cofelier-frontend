"use client";

import { useEffect, useState } from "react";

// Сколько места сверху занимает шапка сайта: меряем, а не угадываем. На
// телефоне в меню она уезжает со страницей (globals.css) — тогда ноль.
export function useHeaderHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const update = () => {
      const sticky = getComputedStyle(header).position === "sticky";
      setHeight(sticky ? header.getBoundingClientRect().height : 0);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return height;
}

// Раздел меню, который сейчас под липкой полосой: последний, чей верх уже
// прошёл её нижний край. Считаем по прокрутке — без лишних наблюдателей на
// каждый раздел.
export function useActiveSection(
  slugs: string[],
  topOffset: number,
): string | null {
  const [active, setActive] = useState<string | null>(slugs[0] ?? null);
  const key = slugs.join("|");

  useEffect(() => {
    const ids = key ? key.split("|") : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = ids[0] ?? null;
      for (const id of ids) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= topOffset + 16) {
          current = id;
        }
      }
      // Последний раздел может быть короче экрана и до полосы не доехать.
      const page = document.documentElement;
      if (page.scrollHeight - window.innerHeight - window.scrollY < 2)
        current = ids.at(-1) ?? current;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key, topOffset]);

  return active;
}
