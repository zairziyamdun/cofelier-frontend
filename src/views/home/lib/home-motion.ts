import { gsap, MOTION_OK, ScrollTrigger, SplitText } from "@/shared/lib/gsap";

import { ROAST_DEGREES, WORKSHOP } from "../config/workshop";

import { heroPassage, passageLength } from "./hero-passage";
import { keepPlace } from "./keep-place";
import { stackWorld } from "./stack-world";
import { storyLength, workshopRange } from "./workshop-range";

// Анимации главной. Разметка серверная и размечена data-атрибутами;
// здесь только поведение. Вступление hero — в CSS (globals.css): оно не ждёт JS.
// Без JS и при prefers-reduced-motion всё видно сразу.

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
      if (!motion) return;

      const world = stackWorld(root);
      const cleanups = [world.clean, passage(root)];
      // Сразу нужен только первый экран. Остальное — следом и по частям: разом
      // это останавливало телефон на 160 мс, когда его уже листают.
      const steps = [
        () => workshopStory(root),
        () => cupStory(root),
        () => {
          root.dataset.story = "ready";
          beamFade(root);
          splitHeadings(root);
          reveals(root);
          return finePointer ? magnetic(root, "[data-magnetic]") : undefined;
        },
        () => keepPlace(root, world.measure),
      ];
      let timer = 0;
      const next = () => {
        const step = steps.shift();
        if (!step) return;
        // add — чтобы gsap снял и эти анимации вместе с остальными.
        context.add(() => {
          cleanups.push(step());
        });
        timer = window.setTimeout(next);
      };
      timer = window.setTimeout(next);
      return () => {
        clearTimeout(timer);
        delete root.dataset.story;
        for (const clean of cleanups.reverse()) clean?.();
      };
    },
  );

  return mm;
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
    // Картинка зерна наезжает вместе с камерой, если 3D ещё не собралось.
    .to(
      all(stack, "[data-hero-still]"),
      { scale: 3, duration: 0.32, ease: "power2.in" },
      0,
    )
    .to(all(stack, "[data-hero-still]"), { opacity: 0, duration: 0.16 }, 0.16)
    .fromTo(next, { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.4)
    .fromTo(
      next,
      { scale: 0.8 },
      { scale: 1, duration: 0.6, ease: "power2.out" },
      0.4,
    );

  const tall = () => {
    const share = getComputedStyle(stack).getPropertyValue("--tall");
    const stage = root.querySelector<HTMLElement>("[data-workshop-stage]");
    return ((Number(share) || 0) * (stage?.offsetHeight ?? 0)) / 100;
  };
  gsap.fromTo(
    next,
    { y: 0 },
    {
      y: () => -tall(),
      ease: "none",
      immediateRender: false,
      scrollTrigger: {
        trigger: stack,
        start: () => `top+=${passageLength(stack)} top`,
        end: () => `+=${Math.max(1, tall())}`,
        scrub: true,
        invalidateOnRefresh: true,
      },
    },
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
    // Последний шаг гаснет уже на спуске к чашке (cupStory).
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

// «Ваша чашка»: на спуске камеры «Помол» гаснет, а вместо него проступает
// заказ. Потом кофе прибывает, и вместе с ним — шаги.
function cupStory(root: HTMLElement) {
  const section = root.querySelector<HTMLElement>("[data-workshop]");
  const order = section?.querySelector<HTMLElement>("[data-order]");
  if (!section || !order) return;

  const lastBeat = all(section, "[data-beat]").at(-1);
  const parts = all(order, "[data-order-part]");
  // Лежит поверх шагов «Мастерской»: до своей очереди скрыт.
  gsap.set(parts, { opacity: 0 });
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        ...workshopRange(section, "descent"),
        scrub: true,
        onUpdate: ({ progress }) =>
          section.toggleAttribute("data-order-here", progress > 0.75),
      },
    })
    .fromTo(
      lastBeat?.querySelectorAll("[data-beat-part]") ?? [],
      { autoAlpha: 1, y: 0 },
      { autoAlpha: 0, y: "-7svh", duration: 0.3, immediateRender: false },
      0.05,
    )
    .fromTo(
      parts,
      { opacity: 0, y: "5svh" },
      { opacity: 1, y: 0, duration: 0.2, stagger: 0.03, ease: "power2.out" },
      // Раньше нельзя: воронка ещё проезжает там, где встанет текст.
      0.68,
    )
    .set({}, {}, 1);

  // С клавиатуры до кнопки можно дойти мимо прокрутки — подвозим экран.
  const onFocus = () => {
    if (section.hasAttribute("data-order-here")) return;
    const { workshop } = storyLength(section);
    const top = section.getBoundingClientRect().top + window.scrollY;
    const screen = window.innerHeight / 100;
    window.scrollTo({ top: top + (workshop + 100) * screen });
  };
  order.addEventListener("focusin", onFocus);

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

  return () => {
    order.removeEventListener("focusin", onFocus);
    section.removeAttribute("data-order-here");
  };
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
