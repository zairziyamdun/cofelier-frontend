// Где сейчас история: одно число на всю «Мастерскую» и «Вашу чашку».
//   0…1 — путь зерна (доли внутри — config/workshop);
//   1…2 — камера спускается за струёй ровно на экран;
//   2…3 — чашка на месте и наполняется.
type StoryLength = {
  /** Длины отрезков в сотых высоты экрана — те же, что в CSS. */
  workshop: number;
  cup: number;
};

const SCREEN = 100;

export function storyMoment(
  progress: number,
  { workshop, cup }: StoryLength,
): number {
  const passed = progress * (workshop + cup);
  if (passed <= workshop) return passed / workshop;
  if (passed <= workshop + SCREEN) return 1 + (passed - workshop) / SCREEN;
  return Math.min(3, 2 + (passed - workshop - SCREEN) / (cup - SCREEN));
}
