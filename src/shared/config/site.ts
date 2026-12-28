// Данные кофейни для шапки, подвала и страницы контактов — в одном месте.
// Адрес, телефон, часы и координаты — вымышленные.
export const site = {
  name: "Cofelier",
  slogan: "Мастерская вашего кофе",
  // Проект — пример работы, а не настоящая кофейня: честно говорим в подвале.
  disclaimer: "Учебный проект, кофейня вымышленная.",
  city: "Алматы",
  address: "ул. Кофейная, 12",
  addressNote: "Вход со двора, вывеска с медной чашкой",
  phone: "+7 700 000 00 00",
  email: "hello@cofelier.kz",
  instagram: "cofelier",
  // weekdays — как в Date.getUTCDay(): 0 — воскресенье.
  hours: [
    {
      days: "Пн–Пт",
      time: "08:00–21:00",
      weekdays: [1, 2, 3, 4, 5],
      open: "08:00",
      close: "21:00",
    },
    {
      days: "Сб–Вс",
      time: "09:00–22:00",
      weekdays: [6, 0],
      open: "09:00",
      close: "22:00",
    },
  ],
  // Казахстан — UTC+5 круглый год.
  utcOffsetHours: 5,
  // Координаты точки на карте: [долгота, широта] — порядок Яндекс.Карт.
  map: { lon: 76.9458, lat: 43.2381, zoom: 16 },
} as const;

export const navigation = [
  { href: "/menu", label: "Меню" },
  { href: "/about", label: "О нас" },
  { href: "/contacts", label: "Контакты" },
] as const;

// tel:-ссылка без пробелов и скобок.
export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
