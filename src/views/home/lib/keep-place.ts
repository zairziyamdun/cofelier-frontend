import { ScrollTrigger } from "@/shared/lib/gsap";

import { passageLength } from "./hero-passage";
import { storyLength } from "./workshop-range";

/** Место в истории: номер отрезка и доля внутри него. */
export type Place = { part: number; share: number };

/** stops — начала отрезков по возрастанию, последний — конец страницы. */
export function placeAt(stops: readonly number[], y: number): Place {
  const last = stops.length - 2;
  let part = 0;
  while (part < last && y >= stops[part + 1]) part += 1;
  const length = stops[part + 1] - stops[part];
  const share = length > 0 ? (y - stops[part]) / length : 0;
  return { part, share: Math.min(1, Math.max(0, share)) };
}

export function scrollOf(stops: readonly number[], { part, share }: Place) {
  return stops[part] + (stops[part + 1] - stops[part]) * share;
}

function readStops(root: HTMLElement) {
  const stack = root.querySelector<HTMLElement>("[data-passage]");
  const stage = root.querySelector<HTMLElement>("[data-workshop-stage]");
  const story = root.querySelector<HTMLElement>("[data-workshop]");
  if (!stack || !stage || !story) return;
  const { workshop, cup } = storyLength(stage);
  const top = story.getBoundingClientRect().top + window.scrollY;
  const px = (share: number) => (stage.offsetHeight * share) / 100;
  return [
    0,
    passageLength(stack),
    top,
    top + px(workshop),
    top + px(workshop + 100),
    top + px(workshop + cup),
    document.documentElement.scrollHeight - window.innerHeight,
  ];
}

/**
 * Телефон повернули — гость остаётся в том же месте истории. Длины отрезков
 * считаются от высоты экрана, и прежняя прокрутка в пикселях показала бы
 * совсем другую сцену. measure — пересчёт раскладки под новый экран.
 */
export function keepPlace(root: HTMLElement, measure: () => void) {
  let width = window.innerWidth;
  let stops = readStops(root);
  let place = stops && placeAt(stops, window.scrollY);
  // Браузер сам сдвигает прокрутку при повороте — это не гость листает.
  let turning = false;

  const onScroll = () => {
    if (turning || window.innerWidth !== width || !stops) return;
    place = placeAt(stops, window.scrollY);
  };
  const restore = () => {
    stops = readStops(root);
    if (!stops || !place) return;
    window.scrollTo({ top: scrollOf(stops, place), behavior: "instant" });
  };
  const onResize = () => {
    // Меняется только высота — это адресная строка, а не поворот.
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    turning = true;
    // Сначала место, потом пересчёт отрезков: иначе GSAP успел бы показать
    // чужую сцену, и её текст остался бы поверх нужной.
    measure();
    restore();
    ScrollTrigger.refresh();
  };
  // ScrollTrigger пересчитывает отрезки чуть позже — тогда место уже точное.
  const onRefresh = () => {
    if (!turning) {
      stops = readStops(root);
      return;
    }
    restore();
    turning = false;
    ScrollTrigger.update();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  ScrollTrigger.addEventListener("refresh", onRefresh);
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    ScrollTrigger.removeEventListener("refresh", onRefresh);
  };
}
