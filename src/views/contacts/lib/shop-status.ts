type Hours = readonly {
  weekdays: readonly number[];
  open: string;
  close: string;
}[];

export type ShopStatus = { isOpen: boolean; text: string; weekday: number };

// Открыто ли сейчас — по времени кофейни, а не телефона гостя: он может
// смотреть сайт из другого города.
export function shopStatus(
  now: Date,
  hours: Hours,
  utcOffsetHours: number,
): ShopStatus {
  const local = new Date(now.getTime() + utcOffsetHours * 3_600_000);
  const weekday = local.getUTCDay();
  const time = local.toISOString().slice(11, 16);
  const on = (day: number) => hours.find((row) => row.weekdays.includes(day));

  const today = on(weekday);
  if (today && time < today.open) {
    return { isOpen: false, text: `Откроемся в ${today.open}`, weekday };
  }
  if (today && time < today.close) {
    return { isOpen: true, text: `Открыто до ${today.close}`, weekday };
  }
  const tomorrow = on((weekday + 1) % 7);
  return {
    isOpen: false,
    text: tomorrow
      ? `Закрыто, откроемся завтра в ${tomorrow.open}`
      : "Сейчас закрыто",
    weekday,
  };
}
