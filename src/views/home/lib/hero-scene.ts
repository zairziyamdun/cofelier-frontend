import { passageLength } from "./hero-passage";

// Очередь 3D-сцен через DOM: «Мастерская» ждёт сигнала на самой секции hero,
// поэтому при каждом заходе на главную всё начинается заново.
const READY_EVENT = "hero-scene-ready";
const READY_ATTR = "data-hero-scene-ready";

export function markHeroSceneReady(hero: HTMLElement) {
  if (hero.hasAttribute(READY_ATTR)) return;
  hero.setAttribute(READY_ATTR, "");
  hero.dispatchEvent(new Event(READY_EVENT));
}

/** Запас, за который зерно успеет собраться до возвращения гостя, экранов. */
const AHEAD = 1.5;

// Обычно вызывает callback сразу. Но если страницу уже пролистали или открыли
// посередине, первой нужна «Мастерская»: пропускаем её вперёд, а зерно
// собираем, когда гость листает обратно или дошла его очередь.
export function afterReturn(
  hero: HTMLElement,
  callback: () => void,
  timeout = 5000,
) {
  const stack = hero.closest<HTMLElement>("[data-passage]");
  const end = passageLength(stack);
  if (window.scrollY < end) {
    callback();
    return () => undefined;
  }
  markHeroSceneReady(hero);
  const stop = () => {
    clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
  };
  const run = () => {
    stop();
    callback();
  };
  let last = window.scrollY;
  const onScroll = () => {
    const back = window.scrollY < last;
    last = window.scrollY;
    if (back && last < end + window.innerHeight * AHEAD) run();
  };
  const timer = setTimeout(run, timeout);
  window.addEventListener("scroll", onScroll, { passive: true });
  return stop;
}

// Вызывает callback, когда зерно на экране, но не позже timeout: если первая
// сцена не собралась, вторая всё равно должна получить шанс.
export function afterHeroScene(
  hero: HTMLElement,
  callback: () => void,
  timeout = 6000,
) {
  if (hero.hasAttribute(READY_ATTR)) {
    callback();
    return () => undefined;
  }
  const stop = () => {
    clearTimeout(timer);
    hero.removeEventListener(READY_EVENT, run);
  };
  const run = () => {
    stop();
    callback();
  };
  const timer = setTimeout(run, timeout);
  hero.addEventListener(READY_EVENT, run);
  return stop;
}
