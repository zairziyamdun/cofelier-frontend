"use client";

import { type RefObject, useEffect, useRef } from "react";

import { type MenuItem, MenuPhotoImage } from "@/entities/menu-item";
import { gsap, MOTION_OK } from "@/shared/lib/gsap";
import { cn } from "@/shared/lib/utils";

import {
  depthOf,
  indexAt,
  MIN_LOOP,
  nearestPosition,
  placeAt,
} from "../lib/drink-queue";

const DRAG_THRESHOLD = 6;
// Кадр фото по умолчанию — высокий стакан; по нему остальным даём масштаб.
const GLASS_RATIO = 468 / 861;

// Напитки в луче. Место выбранного задаёт пустой блок slotRef в вёрстке;
// остальные считаются от него. Позиции пишем прямо в стили: перерисовка
// React на каждый кадр перетаскивания была бы лишней.
export function DrinkQueue({
  items,
  active,
  slotRef,
  onSelect,
  onOpen,
}: {
  items: MenuItem[];
  active: number;
  slotRef: RefObject<HTMLDivElement | null>;
  onSelect: (index: number) => void;
  onOpen: (item: MenuItem) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const position = useRef({ value: active });
  const dragged = useRef(false);
  const place = useRef<() => void>(() => undefined);
  const count = items.length;

  useEffect(() => {
    const root = rootRef.current;
    const slot = slotRef.current;
    const area = root?.parentElement;
    if (!root || !slot || !area) return;
    const drinks = Array.from(root.children) as HTMLElement[];
    const state = position.current;
    let glass = 0;

    const draw = () => {
      drinks.forEach((drink, index) => {
        const { x, y, scale, opacity, haze } = placeAt(
          depthOf(index, state.value, count),
        );
        drink.style.transform = `translate3d(${(x * glass).toFixed(1)}px, ${(y * glass).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        drink.style.opacity = opacity.toFixed(3);
        drink.style.visibility = opacity > 0.01 ? "visible" : "hidden";
        drink.style.zIndex = String(Math.round(scale * 100));
        drink.style.filter =
          haze > 0.02
            ? `blur(${(haze * 3.2).toFixed(2)}px) brightness(${(1 - Math.min(haze, 1) * 0.5).toFixed(3)})`
            : "none";
      });
    };
    place.current = draw;

    // offset*, а не getBoundingClientRect: секция масштабируется при входе.
    const measure = () => {
      glass = Math.min(slot.offsetWidth * 0.6, slot.offsetHeight / 2.5);
      root.style.setProperty("--glass", `${glass.toFixed(1)}px`);
      root.style.left = `${slot.offsetLeft + slot.offsetWidth / 2}px`;
      root.style.top = `${slot.offsetTop + slot.offsetHeight}px`;
      draw();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    observer.observe(area);
    measure();

    // Листание пальцем или мышью; вертикальную прокрутку не перехватываем.
    let start: { x: number; value: number; id: number } | null = null;
    let last = { x: 0, time: 0 };
    let speed = 0;
    const onDown = (event: PointerEvent) => {
      dragged.current = false;
      if (count < 2 || event.button !== 0) return;
      gsap.killTweensOf(state);
      start = { x: event.clientX, value: state.value, id: event.pointerId };
      last = { x: event.clientX, time: event.timeStamp };
      speed = 0;
    };
    const onMove = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return;
      const dx = event.clientX - start.x;
      if (!dragged.current && Math.abs(dx) < DRAG_THRESHOLD) return;
      if (!dragged.current) {
        dragged.current = true;
        area.setPointerCapture(start.id);
      }
      const dt = Math.max(1, event.timeStamp - last.time);
      speed = (event.clientX - last.x) / dt;
      last = { x: event.clientX, time: event.timeStamp };
      state.value = start.value - dx / (glass * 1.5);
      if (count < MIN_LOOP)
        state.value = gsap.utils.clamp(-0.2, count - 0.8, state.value);
      draw();
    };
    const onUp = () => {
      if (!start) return;
      const from = start.value;
      start = null;
      // Короткий быстрый взмах — тоже «следующий».
      const flick = Math.abs(speed) > 0.35 ? -Math.sign(speed) * 0.5 : 0;
      let target = Math.round(state.value + flick);
      if (count < MIN_LOOP) target = gsap.utils.clamp(0, count - 1, target);
      if (target !== from) onSelect(indexAt(target, count));
      settle(state, target, draw);
    };
    area.addEventListener("pointerdown", onDown);
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerup", onUp);
    area.addEventListener("pointercancel", onUp);
    return () => {
      gsap.killTweensOf(state);
      observer.disconnect();
      area.removeEventListener("pointerdown", onDown);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerup", onUp);
      area.removeEventListener("pointercancel", onUp);
    };
  }, [count, onSelect, slotRef]);

  // Выбор из списка названий: очередь подъезжает к нему коротким путём.
  useEffect(() => {
    const state = position.current;
    settle(state, nearestPosition(active, state.value, count), () =>
      place.current(),
    );
  }, [active, count]);

  return (
    <div ref={rootRef} className="absolute z-10 size-0">
      {items.map((item, index) => {
        const photo = item.photos[0];
        const current = index === active;
        const ratio = photo.width / photo.height;
        // Стаканы одной ширины: сливки и лёд делают напиток выше, а не уже.
        const wide = ratio > 0.8;
        return (
          <button
            key={item.id}
            type="button"
            // Соседей выбирают из списка названий; здесь — только мышь и палец.
            tabIndex={current ? undefined : -1}
            aria-hidden={current ? undefined : true}
            aria-label={`Подробнее: ${item.name}`}
            onClick={(event) => {
              // detail 0 — нажатие с клавиатуры: к листанию оно не относится.
              if (dragged.current && event.detail > 0) return;
              if (current) onOpen(item);
              else onSelect(index);
            }}
            className={cn(
              "absolute bottom-0 origin-bottom -translate-x-1/2 cursor-pointer outline-offset-8 will-change-transform",
              index > 0 && "invisible",
            )}
            style={{
              width: `calc(var(--glass) * ${wide ? 1.35 : 1})`,
              left: `calc(var(--glass) * ${wide ? -0.675 : -0.5})`,
              translate: "none",
              aspectRatio: photo.hasAlpha ? ratio : GLASS_RATIO,
            }}
          >
            {/* Тень и отражение: стакан стоит на тёмной стойке, а не висит. */}
            <span
              aria-hidden="true"
              className="absolute inset-x-[-22%] bottom-[-5%] h-[12%] rounded-[50%] bg-radial from-night via-night/70 to-transparent to-70%"
            />
            {photo.hasAlpha && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-[98.5%] h-full drink-reflection"
              >
                <MenuPhotoImage
                  photo={photo}
                  alt=""
                  sizes="20rem"
                  className="bg-transparent p-0"
                />
              </span>
            )}
            <MenuPhotoImage
              photo={photo}
              alt=""
              sizes="20rem"
              className={photo.hasAlpha ? "bg-transparent p-0" : "photo-melt"}
            />
          </button>
        );
      })}
    </div>
  );
}

function settle(state: { value: number }, value: number, draw: () => void) {
  const motion = window.matchMedia(MOTION_OK).matches;
  gsap.to(state, {
    value,
    duration: motion ? 0.9 : 0,
    ease: "power3.out",
    overwrite: true,
    onUpdate: draw,
  });
}
