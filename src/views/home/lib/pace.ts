/** Пауза между кусками работы: отдаёт поток браузеру. */
export type Pause = () => Promise<void>;

/** Дольше этого подряд не считаем: на слабом телефоне это уже кадры. */
const SLICE = 6;
/** Сколько после касания или прокрутки страница считается занятой, мс. */
const SETTLE = 180;
const EVENTS = ["touchstart", "touchmove", "scroll", "wheel"] as const;

const rest = (ms = 0) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Темп сборки 3D. Между кусками браузер успевает нарисовать кадр, а пока
 * страницу листают, сборка стоит — но в сумме не дольше patience мс, иначе
 * у того, кто листает без остановки, сцена не появится никогда.
 */
export function createPace(patience: number) {
  let touched = -Infinity;
  let left = patience;
  const onTouch = () => {
    touched = performance.now();
  };
  for (const name of EVENTS)
    window.addEventListener(name, onTouch, { passive: true });

  const pause: Pause = async () => {
    await rest();
    while (left > 0 && performance.now() - touched < SETTLE) {
      left -= 50;
      await rest(50);
    }
  };
  const stop = () => {
    for (const name of EVENTS) window.removeEventListener(name, onTouch);
  };
  return { pause, stop };
}

/** Для длинных циклов: пауза, только когда кусок и правда затянулся. */
export function sliced(pause: Pause) {
  let since = performance.now();
  return {
    due: () => performance.now() - since > SLICE,
    async rest() {
      await pause();
      since = performance.now();
    },
  };
}
