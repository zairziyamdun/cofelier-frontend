import { ScrollTrigger } from "@/shared/lib/gsap";

// Стопка готова ещё до скрипта (globals.css, вариант stacked): здесь она
// переходит от браузера к GSAP — раскладка от этого не меняется. Если
// напитки выше экрана (телефон), прокрутка сначала довозит их до низа. Высота
// у каждого напитка своя — при смене все отрезки пересчитываем, иначе зерно
// начнёт сыпаться раньше, чем кадр встанет, и поедет вверх вместе с ним.
export function stackWorld(root: HTMLElement) {
  root.dataset.world = "stacked";
  const drinks = root.querySelector<HTMLElement>("[data-passage-next]");
  const stage = root.querySelector<HTMLElement>("[data-workshop-stage]");
  const order = root.querySelector<HTMLElement>("[data-order-body]");
  let tall = 0;
  let spill = 0;
  /** true — раскладка изменилась. */
  const measure = () => {
    if (!drinks || !stage) return false;
    // Экран меряем кадром: innerHeight скачет вместе с адресной строкой.
    const screen = stage.offsetHeight;
    const next = Math.max(0, drinks.offsetHeight - screen);
    const rest = Math.max(0, (order?.offsetHeight ?? 0) - screen);
    if (next === tall && rest === spill) return false;
    tall = next;
    spill = rest;
    root.style.setProperty("--spill", String(rest));
    root.style.setProperty("--tall", String((next / screen) * 100));
    return true;
  };
  measure();
  const observer = new ResizeObserver(() => {
    if (measure()) ScrollTrigger.refresh();
  });
  for (const element of [drinks, stage, order])
    if (element) observer.observe(element);
  const clean = () => {
    observer.disconnect();
    root.dataset.world = "waiting";
    root.style.removeProperty("--tall");
    root.style.removeProperty("--spill");
  };
  return { measure, clean };
}
