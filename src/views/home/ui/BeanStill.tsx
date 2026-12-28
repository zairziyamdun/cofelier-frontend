import { cn } from "@/shared/lib/utils";

import stillCenter from "../images/bean-still-center.webp";
import stillSide from "../images/bean-still-side.webp";

// На компьютере картинки нет: там зерно прилетает само.
const EMPTY =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";

/**
 * Первый кадр зерна картинкой — для телефона, пока собирается 3D. Снят с той
 * же сцены (scripts/bake-bean-still.mjs). Угол зрения камеры задан по высоте,
 * поэтому кадр во всю высоту и по центру совпадает с холстом при любой ширине
 * экрана: лишнее по бокам просто обрезано.
 */
export function BeanStill({ hidden }: { hidden: boolean }) {
  return (
    // Точка наезда — середина главного зерна (hero в config/shots).
    <div
      data-hero-still
      className={cn(
        "absolute inset-0 origin-[calc(50%+5svh)_50%] pointer-fine:hidden wide:origin-[calc(50%+42svh)_65%]",
        // Не invisible: прокрутка масштабирует картинку, и невидимый слой
        // всё равно стоил бы видеокарте кадров и памяти.
        hidden && "hidden",
      )}
    >
      {/* policy-exception: FE-UI-3 next/image пережал бы кадр, и подмена на 3D
          стала бы заметна; выбор файла по форме экрана — тоже через picture. */}
      <picture>
        <source
          media="(pointer: coarse) and (min-aspect-ratio: 1/1)"
          srcSet={stillSide.src}
        />
        <source media="(pointer: coarse)" srcSet={stillCenter.src} />
        <img
          src={EMPTY}
          alt=""
          className="absolute inset-y-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 motion-reduce:fade-bottom"
        />
      </picture>
    </div>
  );
}
