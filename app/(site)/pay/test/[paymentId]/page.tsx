import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Тестовая оплата",
  robots: { index: false },
};

export { TestPaymentPage as default } from "@/views/test-payment";
