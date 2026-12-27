import type { Metadata } from "next";

// По ссылке виден чужой заказ — в поиске ей не место.
export const metadata: Metadata = {
  title: "Ваш заказ",
  robots: { index: false },
};

export { OrderPage as default } from "@/views/order";
