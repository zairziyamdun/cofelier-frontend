import { HeroSection } from "./HeroSection";
import { HomeMotion } from "./HomeMotion";
import { OrderSection } from "./OrderSection";
import { PopularSection } from "./PopularSection";
import { VisitSection } from "./VisitSection";
import { WorkshopSection } from "./WorkshopSection";

// Секции — серверные компоненты; анимации подключает HomeMotion.
export function HomePage() {
  return (
    <HomeMotion>
      {/* Два первых экрана — один кадр: зерно раскрывается, внутри напитки. */}
      <div data-passage>
        <HeroSection />
        <PopularSection />
      </div>
      <WorkshopSection />
      <OrderSection />
      <VisitSection />
    </HomeMotion>
  );
}
