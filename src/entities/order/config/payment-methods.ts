import type { PaymentMethod } from "../model/types";

export const paymentMethods: {
  value: PaymentMethod;
  label: string;
  hint?: string;
}[] = [
  { value: "kaspi", label: "Kaspi" },
  { value: "halyk", label: "Halyk" },
  { value: "other_bank", label: "Другой банк", hint: "по QR" },
  { value: "card", label: "Карта", hint: "Apple Pay, Google Pay" },
];

export function paymentMethodLabel(method: PaymentMethod): string {
  return paymentMethods.find((item) => item.value === method)?.label ?? method;
}
