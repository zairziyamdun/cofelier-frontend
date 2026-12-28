import type { Metadata } from "next";
import { Manrope, Playfair_Display } from "next/font/google";

import { Providers } from "@/app/providers";
import { cn } from "@/shared/lib/utils";
import "@/app/styles/globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin", "cyrillic"],
  // Курсив — для акцентных слов в заголовках главной.
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "Cofelier — Мастерская вашего кофе",
    template: "%s — Cofelier",
  },
  description: "Кофейня-мастерская со своей обжаркой",
  // Карточка ссылки в соцсетях и мессенджерах; картинка — opengraph-image.jpg.
  openGraph: { type: "website", siteName: "Cofelier", locale: "ru_RU" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={cn("h-full antialiased", manrope.variable, playfair.variable)}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
