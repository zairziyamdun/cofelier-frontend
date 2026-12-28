import { describe, expect, it } from "vitest";

import { site } from "@/shared/config";

import { shopStatus } from "./shop-status";

// 28 декабря 2026 — понедельник; время в UTC, кофейня — на 5 часов впереди.
const at = (iso: string) =>
  shopStatus(new Date(iso), site.hours, site.utcOffsetHours);

describe("открыта ли кофейня", () => {
  it("днём открыта, ровно в час закрытия — уже нет", () => {
    expect(at("2026-12-28T07:00:00Z")).toMatchObject({
      isOpen: true,
      text: "Открыто до 21:00",
      weekday: 1,
    });
    expect(at("2026-12-28T16:00:00Z")).toMatchObject({
      isOpen: false,
      text: "Закрыто, откроемся завтра в 08:00",
    });
  });

  it("рано утром говорит, во сколько откроется сегодня", () => {
    expect(at("2026-12-28T02:59:00Z").text).toBe("Откроемся в 08:00");
    expect(at("2026-12-28T03:00:00Z").isOpen).toBe(true);
  });

  it("день недели — по кофейне, а не по UTC", () => {
    // В UTC ещё пятница, в Алматы уже суббота.
    expect(at("2027-01-01T20:00:00Z")).toMatchObject({
      weekday: 6,
      text: "Откроемся в 09:00",
    });
    expect(at("2027-01-01T17:00:00Z").text).toContain("завтра в 09:00");
  });
});
