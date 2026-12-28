import { MOTION_OK, ScrollTrigger } from "@/shared/lib/gsap";

import type { Layout } from "../config/shots";

import { createPace } from "./pace";
import type { StudioScene } from "./studio-scene";

type NetworkInformation = { saveData?: boolean };

/** Сколько всего сборка на телефоне ждёт, пока страницу листают, мс. */
const PATIENCE = 2500;

type SceneOptions = {
  create: (
    canvas: HTMLCanvasElement,
    look: {
      fogColor: string;
      animated: boolean;
      layout: Layout;
      light: boolean;
    },
  ) => StudioScene;
  /** Предмет сбоку от текста, а не под заголовком. */
  side: boolean;
  /** Отрезок прокрутки, который ведёт сцену. */
  range: ScrollTrigger.StaticVars;
  /** Кадр, который показываем, если анимации отключены. */
  still?: number;
  /** Перевод доли прокрутки в момент сцены; без него — сама доля. */
  moment?: (progress: number) => number;
  /** На каком конце отрезка в кадре пусто: там сцену не рисуем совсем. */
  empty: 0 | 1;
  onProgress?: (progress: number, canvas: HTMLCanvasElement) => void;
  /** Моменты, которые рисуем заранее, пока холст не виден. */
  warmUp?: number[];
  /** Сцена собрана: можно показывать. */
  onReady: () => void;
};

/**
 * Ставит 3D-сцену в блок и связывает с браузером: размер, видимость, курсор,
 * прокрутка. Сцена — украшение: без WebGL, при экономии трафика или ошибке
 * блок просто остаётся пустым. Возвращает очистку.
 */
export function mountScene(
  wrap: HTMLElement,
  {
    create,
    side,
    range,
    still = 0,
    moment,
    empty,
    onProgress,
    warmUp = [],
    onReady,
  }: SceneOptions,
) {
  const connection = (navigator as { connection?: NetworkInformation })
    .connection;
  if (connection?.saveData) return;

  const animated = window.matchMedia(MOTION_OK).matches;
  // Палец вместо мыши — телефон или планшет: видеокарта там слабее.
  const light = window.matchMedia("(pointer: coarse)").matches;

  // Холст создаём на каждый запуск: после dispose его WebGL-контекст потерян
  // навсегда, и повторный монтаж (StrictMode) на том же холсте не рисует.
  const canvas = document.createElement("canvas");
  canvas.className = "block size-full";
  wrap.append(canvas);

  let scene: StudioScene;
  try {
    scene = create(canvas, {
      fogColor: getComputedStyle(wrap).getPropertyValue("--night").trim(),
      animated,
      layout: side ? "side" : "center",
      light,
    });
  } catch {
    canvas.remove();
    return;
  }

  const resize = () => scene.resize(wrap.clientWidth, wrap.clientHeight);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);

  // Рисуем, только пока сцена на экране, её отрезок не пройден и вкладка активна.
  let inView = true;
  // До первого события прокрутки мы в начале отрезка.
  let blank = animated && empty === 0;
  let ready = false;
  const sync = () => {
    if (ready && inView && !blank && !document.hidden) scene.start();
    else scene.stop();
    // Пустой холст убираем совсем: браузер не тратит кадр на его наложение.
    canvas.style.visibility = blank ? "hidden" : "";
  };
  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  viewObserver.observe(wrap);
  document.addEventListener("visibilitychange", sync);

  const onPointer = (event: PointerEvent) =>
    scene.setPointer(
      (event.clientX / window.innerWidth) * 2 - 1,
      (event.clientY / window.innerHeight) * 2 - 1,
    );
  let trigger: ScrollTrigger | undefined;
  if (animated) {
    window.addEventListener("pointermove", onPointer, { passive: true });
    trigger = ScrollTrigger.create({
      ...range,
      onUpdate: ({ progress }) => {
        scene.setScroll(moment ? moment(progress) : progress);
        blank = progress === empty;
        onProgress?.(progress, canvas);
        sync();
      },
    });
  } else scene.setScroll(still);

  let cancelled = false;
  const { pause, stop } = createPace(light ? PATIENCE : 0);
  const prepare = async () => {
    await scene.load(pause);
    if (cancelled) return;
    resize();
    if (animated) await scene.warmUp(warmUp, pause);
    if (cancelled) return;
    ready = true;
    sync();
    onReady();
  };
  // При ошибке блок остаётся пустым: сцена — украшение.
  prepare()
    .catch(() => undefined)
    .finally(stop);

  return () => {
    cancelled = true;
    stop();
    trigger?.kill();
    window.removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", sync);
    viewObserver.disconnect();
    resizeObserver.disconnect();
    scene.dispose();
    canvas.remove();
  };
}
