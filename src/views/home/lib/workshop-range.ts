// Прокрутка сцены «Мастерская»: от момента, когда её кадр встал на экран
// поверх напитков, до конца секции.
export function workshopRange(inside: Element) {
  return {
    trigger: inside.closest<HTMLElement>("[data-workshop]"),
    start: "top top",
    end: "bottom bottom",
    invalidateOnRefresh: true,
  };
}
