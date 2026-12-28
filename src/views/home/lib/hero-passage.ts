// Проход сквозь зерно: сколько прокрутки занимает переход от первого экрана
// к напиткам. Длину задаёт CSS (--passage), здесь её только читаем;
// в конце оставляем запас, чтобы открывшиеся напитки постояли на месте.
const DWELL = 0.14;

export function heroPassage(inside: Element) {
  const root = inside.closest<HTMLElement>("[data-passage]");
  return {
    trigger: root,
    start: "top top",
    end: () => {
      if (!root) return "+=1";
      const stage = root.querySelector<HTMLElement>("[data-passage-next]");
      const length = root.offsetHeight - (stage?.offsetHeight ?? 0);
      return `+=${Math.max(1, length * (1 - DWELL))}`;
    },
    invalidateOnRefresh: true,
  };
}
