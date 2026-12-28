const DWELL = 0.14;

// Проход сквозь зерно: сколько прокрутки занимает переход от первого экрана
// к напиткам. Длину задаёт CSS (--passage и --exit), здесь её только читаем;
// в конце оставляем запас, чтобы открывшиеся напитки постояли на месте.
export function heroPassage(inside: Element) {
  const root = inside.closest<HTMLElement>("[data-passage]");
  return {
    trigger: root,
    start: "top top",
    end: () => `+=${Math.max(1, passageLength(root) * (1 - DWELL))}`,
    invalidateOnRefresh: true,
  };
}

/** Прокрутка от первого экрана до открытых напитков, px. */
export function passageLength(root: HTMLElement | null) {
  const stage = root?.querySelector<HTMLElement>("[data-passage-next]");
  if (!root || !stage) return 0;
  const style = getComputedStyle(root);
  const passage = Number(style.getPropertyValue("--passage")) || 1;
  const exit = Number(style.getPropertyValue("--exit")) || 0;
  // Остаток секции — это проход и уход напитков, вместе.
  return (
    ((root.offsetHeight - stage.offsetHeight) * passage) / (passage + exit)
  );
}
