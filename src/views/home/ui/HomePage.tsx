import { HeroSection } from "./HeroSection";
import { HomeMotion } from "./HomeMotion";
import { OrderSection } from "./OrderSection";
import { PopularSection } from "./PopularSection";
import { Preloader } from "./Preloader";
import { WorkshopSection } from "./WorkshopSection";

// Секции — серверные компоненты; анимации подключает HomeMotion.
export function HomePage() {
  return (
    <>
      <Preloader />
      <HomeMotion>
        {/* Два первых экрана — один кадр: зерно раскрывается, внутри напитки. */}
        <div data-passage>
          <HeroSection />
          <PopularSection />
        </div>
        {/* И дальше один кадр на две секции: зерно, помол, чашка. Обёртка
          заходит поверх напитков — клики должны проходить сквозь неё. */}
        <div data-workshop className="pointer-events-none relative">
          <WorkshopSection />
          <OrderSection />
        </div>
      </HomeMotion>
    </>
  );
}
