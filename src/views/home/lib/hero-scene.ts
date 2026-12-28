// Очередь 3D-сцен через DOM: «Мастерская» ждёт сигнала на самой секции hero,
// поэтому при каждом заходе на главную всё начинается заново.
const READY_EVENT = "hero-scene-ready";
const READY_ATTR = "data-hero-scene-ready";

export function markHeroSceneReady(hero: HTMLElement) {
  if (hero.hasAttribute(READY_ATTR)) return;
  hero.setAttribute(READY_ATTR, "");
  hero.dispatchEvent(new Event(READY_EVENT));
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
