// Прокрутка «Мастерской» и «Вашей чашки»: один прилипший кадр на две секции.
// Длины отрезков задаёт CSS (--workshop и --cup), здесь их только читаем.

const wrapOf = (inside: Element) =>
  inside.closest<HTMLElement>("[data-workshop]");

/** Длины отрезков в сотых высоты экрана. */
export function storyLength(inside: Element) {
  const wrap = wrapOf(inside);
  const read = (name: string) =>
    (wrap && Number(getComputedStyle(wrap).getPropertyValue(name))) || 0;
  return { workshop: read("--workshop"), cup: read("--cup") };
}

type Part = "all" | "workshop" | "descent" | "pour";

/** Отрезок прокрутки: вся история или одна её часть. */
export function workshopRange(inside: Element, part: Part = "all") {
  const wrap = wrapOf(inside);
  const edges = (): [number, number] => {
    const { workshop, cup } = storyLength(inside);
    const total = workshop + cup;
    if (part === "workshop") return [0, workshop];
    if (part === "descent") return [workshop, workshop + 100];
    if (part === "pour") return [workshop + 100, total];
    return [0, total];
  };
  // Высоту экрана берём у самого кадра: адресная строка телефона её не меняет.
  const px = (share: number) => {
    const stage = wrap?.querySelector<HTMLElement>("[data-workshop-stage]");
    return ((stage?.offsetHeight ?? 0) * share) / 100;
  };
  return {
    trigger: wrap,
    start: () => `top+=${px(edges()[0])} top`,
    end: () => `top+=${Math.max(1, px(edges()[1]))} top`,
    invalidateOnRefresh: true,
  };
}
