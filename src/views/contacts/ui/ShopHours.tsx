"use client";

import { useSyncExternalStore } from "react";

import { site } from "@/shared/config";
import { cn } from "@/shared/lib/utils";

import { shopStatus } from "../lib/shop-status";

const MINUTE = 60_000;

function subscribe(listener: () => void) {
  const timer = setInterval(listener, MINUTE / 2);
  return () => clearInterval(timer);
}

// Часы работы и «открыто сейчас». На сервере времени гостя нет — статус
// появляется после загрузки, место под него занято заранее.
export function ShopHours() {
  const minute = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / MINUTE),
    () => null,
  );
  const status =
    minute === null
      ? null
      : shopStatus(new Date(minute * MINUTE), site.hours, site.utcOffsetHours);

  return (
    <div>
      <p className="flex min-h-7 items-center gap-2.5 text-lg">
        {status && (
          <>
            <span
              aria-hidden="true"
              className={cn(
                "size-2.5 shrink-0 rounded-full",
                status.isOpen ? "bg-copper" : "border border-muted-foreground",
              )}
            />
            {status.text}
          </>
        )}
      </p>
      <dl className="mt-2 flex flex-col gap-1">
        {site.hours.map((row) => {
          const today =
            status !== null &&
            row.weekdays.some((day) => day === status.weekday);
          return (
            <div
              key={row.days}
              className={cn(
                "flex gap-4",
                today ? "font-medium" : "text-muted-foreground",
              )}
            >
              <dt className="w-16">{row.days}</dt>
              <dd className="tabular-nums">{row.time}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
