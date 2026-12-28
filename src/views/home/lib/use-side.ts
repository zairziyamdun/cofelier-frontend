import { useSyncExternalStore } from "react";

// Решает форма экрана, а не ширина: сбоку предмету есть место и на телефоне,
// повёрнутом набок, а на вертикальном планшете ему там тесно. То же условие —
// вариант wide в globals.css.
const WIDE = "(min-aspect-ratio: 1/1)";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Предмет сбоку от текста; меняется, когда телефон повернули. */
export function useSide() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}
