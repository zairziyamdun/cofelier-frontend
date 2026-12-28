import { workshop } from "../config/content";

import { WorkshopSceneLazy } from "./WorkshopSceneLazy";

// «Мастерская»: путь одного зерна в трёх шагах. С анимациями шаги лежат
// стопкой в прилипшем кадре и сменяются прокруткой (lib/home-motion), без
// них — идут друг под другом. Слои те же, что в hero: название шага позади
// зерна, подробности впереди.
export function WorkshopSection() {
  return (
    <section
      data-workshop
      aria-labelledby="workshop-title"
      className="pointer-events-none relative"
    >
      <h2 id="workshop-title" className="sr-only">
        {workshop.title}
      </h2>
      <div data-workshop-stage className="relative isolate">
        <div
          aria-hidden="true"
          className="sticky top-0 z-10 -mb-[100svh] h-svh workshop-fade"
        >
          <WorkshopSceneLazy />
        </div>
        {workshop.beats.map((beat, index) => (
          <article
            key={beat.title}
            data-beat
            className="mx-auto flex min-h-svh w-full max-w-6xl flex-col px-4 pt-30 pb-20 sm:pt-20 md:pt-[calc(4rem+9svh)] md:pb-[9svh] [@media(max-height:600px)]:pb-6"
          >
            <p
              data-beat-part
              className="text-xs tracking-[0.2em] text-copper uppercase md:text-sm"
            >
              {workshop.eyebrow} · {index + 1} из {workshop.beats.length}
            </p>
            <h3
              data-beat-part
              className="mt-3 font-heading text-[min(15vw,18svh,4.5rem)] leading-[0.95] tracking-tight md:mt-5 md:text-[min(12vw,22svh,11rem)]"
            >
              {beat.title}
            </h3>
            <div
              data-beat-part
              className="relative z-20 mt-auto flex max-w-sm flex-col gap-3 pt-[24svh] md:pt-6 [@media(max-height:480px)]:pt-2"
            >
              {beat.degrees && (
                <p className="font-heading text-4xl text-copper lining-nums tabular-nums md:text-6xl [@media(max-height:480px)]:text-2xl">
                  <span data-roast-degrees>{beat.degrees}</span>°
                </p>
              )}
              <p className="text-base text-pretty text-cream/80 md:text-lg">
                {beat.text}
              </p>
              <p className="text-sm text-pretty text-cream/60 [@media(max-height:480px)]:hidden">
                {beat.note}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
