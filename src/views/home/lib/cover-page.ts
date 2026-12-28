/**
 * Закрывает страницу под прелоадером от клавиатуры и скринридера: иначе Tab
 * уводит на ссылку, которой не видно. Возвращает очистку.
 */
export function coverPage(cover: HTMLElement) {
  const parent = cover.parentElement;
  if (!parent) return;
  const covered = new Set<HTMLElement>();
  const close = () => {
    for (const element of parent.children) {
      if (!(element instanceof HTMLElement)) continue;
      if (element === cover || element.inert) continue;
      element.inert = true;
      covered.add(element);
    }
  };
  close();
  // Полоса корзины приходит позже, когда загрузятся её данные.
  const observer = new MutationObserver(close);
  observer.observe(parent, { childList: true });
  return () => {
    observer.disconnect();
    for (const element of covered) element.inert = false;
  };
}
