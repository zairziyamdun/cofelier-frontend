import { Navigation, Phone } from "lucide-react";
import type { ReactNode } from "react";

import { phoneHref, site } from "@/shared/config";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";
import { StudioMain } from "@/shared/ui/studio-main";

import {
  yandexMapLinkUrl,
  yandexMapWidgetUrl,
  yandexRouteUrl,
} from "../lib/map-urls";
import { ShopHours } from "./ShopHours";

const linkClass =
  "flex min-h-11 items-center self-start text-lg text-copper underline-offset-4 hover:underline";

export function ContactsPage() {
  return (
    <StudioMain>
      <h1 className="font-heading text-5xl leading-none tracking-tight md:text-7xl">
        Контакты
      </h1>

      <div className="mt-6 grid gap-10 md:mt-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
        <div className="flex flex-col gap-8">
          <div>
            <address className="not-italic">
              <span className="block font-heading text-2xl leading-snug">
                {site.city}, {site.address}
              </span>
              <span className="mt-1 block text-muted-foreground">
                {site.addressNote}
              </span>
            </address>
            {/* За этим сюда и заходят с телефона: доехать или позвонить. */}
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={yandexRouteUrl(site.map)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  buttonVariants({ variant: "copper", size: "lg" }),
                  "flex-1 px-5 sm:flex-none",
                )}
              >
                <Navigation aria-hidden="true" />
                Маршрут
              </a>
              <a
                href={phoneHref(site.phone)}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-12 flex-1 rounded-full px-5 text-base sm:flex-none",
                )}
              >
                <Phone aria-hidden="true" />
                Позвонить
              </a>
            </div>
          </div>

          <Block id="hours-title" title="Часы работы">
            <ShopHours />
          </Block>

          <Block id="reach-title" title="Написать">
            <div className="flex flex-col">
              <a href={`mailto:${site.email}`} className={linkClass}>
                {site.email}
              </a>
              <a
                href={`https://instagram.com/${site.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Instagram: @{site.instagram}
              </a>
              <p className="mt-2 text-muted-foreground">
                Телефон: <span className="tabular-nums">{site.phone}</span>
              </p>
            </div>
          </Block>
        </div>

        <div className="flex flex-col">
          <iframe
            title={`Cofelier на карте: ${site.city}, ${site.address}`}
            src={yandexMapWidgetUrl(site.map)}
            loading="lazy"
            className="aspect-square w-full rounded-2xl bg-card sm:aspect-video md:aspect-auto md:min-h-112 md:flex-1"
          />
          <a
            href={yandexMapLinkUrl(site.map)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex min-h-11 items-center self-start text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Открыть в Яндекс Картах
          </a>
        </div>
      </div>
    </StudioMain>
  );
}

function Block({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 text-sm text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}
