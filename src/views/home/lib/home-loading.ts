// Загрузка главной: что уже готово и открыт ли первый экран. Состояние живёт
// в модуле, пока открыта вкладка: при возврате на главную всё уже в кеше, и
// прелоадер второй раз не нужен.

/** Чего ждёт прелоадер, по порядку, и какая это доля загрузки. */
const PARTS = { fonts: 0.15, hero: 0.5, workshop: 0.35 } as const;

export type LoadingPart = keyof typeof PARTS;

const loaded = new Set<LoadingPart>();
const listeners = new Set<() => void>();
let opened = false;

/**
 * До какой отметки наполнять знак. Пока часть грузится, понемногу занимаем
 * из её доли: знак не замирает, но и не обещает лишнего.
 */
export function fillTarget(done: ReadonlySet<LoadingPart>): number {
  const parts = Object.entries(PARTS) as [LoadingPart, number][];
  const ready = parts.reduce(
    (sum, [part, share]) => sum + (done.has(part) ? share : 0),
    0,
  );
  const next = parts.find(([part]) => !done.has(part));
  return next ? ready + next[1] * 0.6 : 1;
}

/** Насколько наполнен знак; needed — чего ждать, если не всего. */
export function loadingFill(needed?: LoadingPart[]) {
  return needed?.every((part) => loaded.has(part)) ? 1 : fillTarget(loaded);
}

/** Сколько гость уже ждёт. Он ждёт с открытия страницы, а не с запуска
 *  скрипта; пришли с другой страницы сайта — ждём с нуля. */
export function waitedBefore() {
  const [visit] = performance.getEntriesByType("navigation");
  const direct = visit && new URL(visit.name).pathname === location.pathname;
  return direct ? performance.now() : 0;
}

const SLOW = 3000;
let slow: boolean | undefined;

/** Скрипт шёл долго — сеть или телефон медленные. Тогда 3D под прелоадером не
 *  ждём: сначала текст и кнопки, сцена догрузится после вступления. */
export function isSlowStart() {
  slow ??= waitedBefore() > SLOW;
  return slow;
}

export function markLoaded(part: LoadingPart) {
  if (loaded.has(part)) return;
  loaded.add(part);
  for (const listener of [...listeners]) listener();
}

export function onLoading(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const isHomeOpened = () => opened;

const waiting = new Set<() => void>();

/** Прелоадер уходит: пора начинать вступление. */
export function openHome() {
  opened = true;
  const callbacks = [...waiting];
  waiting.clear();
  for (const callback of callbacks) callback();
}

export function afterOpened(callback: () => void) {
  if (opened) {
    callback();
    return () => undefined;
  }
  waiting.add(callback);
  return () => {
    waiting.delete(callback);
  };
}
