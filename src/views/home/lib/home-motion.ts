import { gsap, MOTION_OK, ScrollTrigger, SplitText } from "@/shared/lib/gsap";

import { ROAST_DEGREES, WORKSHOP } from "../config/workshop";

import { markHeroIntroDone } from "./hero-intro";
import { afterOpened, isHomeOpened } from "./home-loading";
import { heroPassage, passageLength } from "./hero-passage";
import { workshopRange } from "./workshop-range";

// Анимации главной. Разметка серверная и размечена data-атрибутами;
// здесь только поведение. Без JS и при prefers-reduced-motion всё видно сразу.

const all = (root: ParentNode, selector: string) =>
  gsap.utils.toArray<HTMLElement>(root.querySelectorAll(selector));

export function setupHomeMotion(root: HTMLElement) {
  const mm = gsap.matchMedia();

  mm.add(
    {
      motion: MOTION_OK,
      finePointer: "(hover: hover) and (pointer: fine)",
    },
    (context) => {
      const { motion, finePointer } = context.conditions as gsap.Conditions;
      const hero = root.querySelector<HTMLElement>("[data-hero]");
      if (!motion) {
        // Без анимаций интро нет — 3D-сцене hero ждать нечего.
        if (hero) markHeroIntroDone(hero);
        return;
      }

      const cleanWorld = stackWorld(root);
      const cleanPassage = passage(root);
      const cleanWorkshop = workshopStory(root);
      beamFade(root);
      const cleanIntro = heroIntro(root);
      splitHeadings(root);
      reveals(root);
      cupStory(root);
      const cleanMagnetic = finePointer
        ? magnetic(root, "[data-magnetic]")
        : undefined;
      return () => {
        cleanIntro?.();
        cleanWorkshop?.();
        cleanPassage?.();
        cleanWorld();
        cleanMagnetic?.();
      };
    },
  );

  return mm;
}

// Заголовок собирается по буквам из-под маски, остальное — следом.
function heroIntro(root: HTMLElement) {
  const hero = root.querySelector<HTMLElement>("[data-hero]");
  const title = hero?.querySelector<HTMLElement>("[data-hero-title]");
  if (!hero || !title) {
    if (hero) markHeroIntroDone(hero);
    return;
  }

  // Скелетон текста (globals.css) уходит, как только интро готово начаться.
  hero.setAttribute("data-hero-started", "");
  const fades = all(root, "[data-hero-fade]");
  gsap.set(fades, { autoAlpha: 0, y: 32 });

  // Под прелоадером заголовок уже разбит, но ждёт, пока экран откроется.
  let intro: gsap.core.Timeline | undefined;
  const stopWaiting = afterOpened(() => intro?.play());

  SplitText.create(all(title, "[data-hero-line]"), {
    type: "lines,words,chars",
    mask: "lines",
    autoSplit: true,
    onSplit(self) {
      gsap.set(title, { autoAlpha: 1 });
      // Запас снизу, чтобы маска не срезала хвосты букв.
      gsap.set(self.masks, { paddingBottom: "0.2em", marginBottom: "-0.2em" });
      // 3D-сцена стартует после интро: её запуск блокирует поток
      // на сотни мс, и буквы в это время шли бы рывками.
      const tl = gsap.timeline({
        paused: !isHomeOpened(),
        defaults: { ease: "expo.out" },
        onComplete: () => {
          gsap.set(self.masks, { overflow: "visible" });
          markHeroIntroDone(hero);
        },
      });
      tl.from(self.chars, {
        yPercent: 120,
        rotate: 8,
        duration: 1.3,
        stagger: 0.03,
        delay: 0.15,
      }).to(
        fades,
        { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.12 },
        "-=0.9",
      );
      intro = tl;
      return tl;
    },
  });
  return stopWaiting;
}

// Луч общий на всю страницу. К подвалу он слабеет: там мелкий текст.
function beamFade(root: HTMLElement) {
  const beam = root.querySelector("[data-studio-beam]");
  const workshop = root.querySelector("[data-workshop]");
  if (!beam || !workshop) return;
  gsap.to(beam, {
    opacity: 0.35,
    ease: "none",
    scrollTrigger: {
      trigger: workshop,
      start: "bottom bottom",
      end: "bottom top",
      scrub: true,
    },
  });
}

// Первые три сцены лежат стопкой и прилипают к экрану (globals.css). Если
// напитки выше экрана (маленький телефон), их сначала дают долистать.
function stackWorld(root: HTMLElement) {
  root.dataset.world = "stacked";
  const drinks = root.querySelector<HTMLElement>("[data-passage-next]");
  const measure = () => {
    const tall = !!drinks && drinks.offsetHeight > window.innerHeight + 8;
    if (tall === root.hasAttribute("data-tall-drinks")) return;
    root.toggleAttribute("data-tall-drinks", tall);
    ScrollTrigger.refresh();
  };
  measure();
  const observer = new ResizeObserver(measure);
  if (drinks) observer.observe(drinks);
  return () => {
    observer.disconnect();
    delete root.dataset.world;
    root.removeAttribute("data-tall-drinks");
  };
}

// Первый экран и напитки лежат стопкой: пока камера входит в борозду
// (lib/bean-field), текст hero уходит, а напитки проступают в раскрытой щели.
function passage(root: HTMLElement) {
  const stack = root.querySelector<HTMLElement>("[data-passage]");
  const next = stack?.querySelector<HTMLElement>("[data-passage-next]");
  if (!stack || !next) return;

  const range = heroPassage(stack);
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        ...range,
        scrub: true,
        onUpdate: ({ progress }) =>
          stack.toggleAttribute("data-arrived", progress > 0.75),
      },
    })
    .to(
      all(stack, "[data-hero-exit]"),
      { y: "-9svh", autoAlpha: 0, duration: 0.3, stagger: 0.03 },
      0.02,
    )
    .fromTo(next, { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.4)
    .fromTo(
      next,
      { scale: 0.8 },
      { scale: 1, duration: 0.6, ease: "power2.out" },
      0.4,
    );

  // С клавиатуры в напитки можно попасть мимо прокрутки — подвозим экран.
  const onFocus = () => {
    const visible =
      stack.hasAttribute("data-arrived") &&
      !root.hasAttribute("data-drinks-gone");
    if (visible) return;
    const top = stack.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + passageLength(stack) });
  };
  next.addEventListener("focusin", onFocus);
  return () => {
    next.removeEventListener("focusin", onFocus);
    stack.removeAttribute("data-arrived");
  };
}

// Заголовки секций выезжают построчно из-под маски при появлении.
function splitHeadings(root: HTMLElement) {
  for (const heading of all(root, "[data-split]")) {
    SplitText.create(heading, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (self) => {
        // Запас снизу, чтобы маска не срезала хвосты букв.
        gsap.set(self.masks, {
          paddingBottom: "0.2em",
          marginBottom: "-0.2em",
        });
        return gsap.from(self.lines, {
          yPercent: 130,
          duration: 1.2,
          stagger: 0.12,
          ease: "expo.out",
          scrollTrigger: { trigger: heading, start: "top 88%", once: true },
        });
      },
    });
  }
}

// «Мастерская» ложится поверх напитков: они уходят в темноту за сыплющимся
// зерном, дальше шаги сменяют друг друга вместе с 3D (lib/workshop-field).
function workshopStory(root: HTMLElement) {
  const section = root.querySelector<HTMLElement>("[data-workshop]");
  const drinks = root.querySelector<HTMLElement>("[data-popular]");
  if (!section || !drinks) return;

  const degrees = section.querySelector<HTMLElement>("[data-roast-degrees]");
  const [from, to] = ROAST_DEGREES;
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      ...workshopRange(section, "workshop"),
      scrub: true,
      onUpdate: ({ progress }) => {
        root.toggleAttribute("data-drinks-gone", progress > WORKSHOP.leave[1]);
        if (!degrees) return;
        const heat = gsap.utils.clamp(
          0,
          1,
          gsap.utils.normalize(...WORKSHOP.roast, progress),
        );
        degrees.textContent = String(Math.round(from + (to - from) * heat));
      },
    },
  });

  const [leave, gone] = WORKSHOP.leave;
  timeline.fromTo(
    drinks,
    { opacity: 1 },
    { opacity: 0, duration: gone - leave },
    leave,
  );
  all(section, "[data-beat]").forEach((beat, index) => {
    const parts = beat.querySelectorAll("[data-beat-part]");
    const [enter, exit] = WORKSHOP.beats[index];
    // Шаги лежат стопкой: до своей очереди каждый скрыт.
    gsap.set(parts, { autoAlpha: 0 });
    timeline.fromTo(
      parts,
      { autoAlpha: 0, y: "7svh" },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.05,
        stagger: 0.008,
        ease: "power2.out",
      },
      enter,
    );
    // Последний шаг не гасим: он уезжает вверх вместе с кадром.
    if (exit < 1)
      timeline.to(
        parts,
        { autoAlpha: 0, y: "-7svh", duration: 0.04, immediateRender: false },
        exit - 0.04,
      );
  });
  // Длина таймлайна — ровно 1: его время совпадает с долей прокрутки.
  timeline.set({}, {}, 1);

  return () => {
    root.removeAttribute("data-drinks-gone");
    if (degrees) degrees.textContent = String(to);
  };
}

// Карточки и блоки появляются пачками — один ScrollTrigger на группу.
function reveals(root: HTMLElement) {
  const items = all(root, "[data-reveal]");
  if (!items.length) return;
  gsap.set(items, { autoAlpha: 0, y: 56 });

  ScrollTrigger.batch(items, {
    start: "top 88%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        duration: 1.1,
        stagger: 0.12,
        ease: "expo.out",
        overwrite: true,
      }),
  });
}

// «Ваша чашка» приезжает снизу, как обычная прокрутка: «Помол» уходит вверх
// с той же скоростью, с какой спускается камера. Потом кофе прибывает, а
// вместе с ним — шаги заказа.
function cupStory(root: HTMLElement) {
  const section = root.querySelector<HTMLElement>("[data-workshop]");
  const order = section?.querySelector<HTMLElement>("[data-order]");
  if (!section || !order) return;

  gsap.to(all(section, "[data-beat]").slice(-1), {
    y: "-100svh",
    ease: "none",
    scrollTrigger: { ...workshopRange(section, "descent"), scrub: true },
  });

  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { ...workshopRange(section, "pour"), scrub: true },
  });
  timeline.fromTo(
    order.querySelector("[data-order-line]"),
    { scaleY: 0.12 },
    { scaleY: 1, duration: 0.8 },
    0,
  );
  // Первый шаг горит сразу: заказать можно, не дожидаясь полной чашки.
  all(order, "[data-order-step]").forEach((step, index) => {
    if (index === 0) return;
    timeline.fromTo(
      step,
      { opacity: 0.45 },
      { opacity: 1, duration: 0.15 },
      index * 0.33 - 0.05,
    );
  });
  timeline.set({}, {}, 1);
}

// «Магнитные» кнопки тянутся к курсору — только для мыши. Селектор свой у
// каждого вызова: витрина подгружается позже и цепляет свои кнопки сама.
function magnetic(root: HTMLElement, selector: string) {
  const cleanups = all(root, selector).map((element) => {
    const toX = gsap.quickTo(element, "x", {
      duration: 0.6,
      ease: "power3.out",
    });
    const toY = gsap.quickTo(element, "y", {
      duration: 0.6,
      ease: "power3.out",
    });

    const onMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      toX((event.clientX - rect.left - rect.width / 2) * 0.35);
      toY((event.clientY - rect.top - rect.height / 2) * 0.35);
    };
    const onLeave = () => {
      toX(0);
      toY(0);
    };

    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", onLeave);
    return () => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
    };
  });

  return () => cleanups.forEach((cleanup) => cleanup());
}
