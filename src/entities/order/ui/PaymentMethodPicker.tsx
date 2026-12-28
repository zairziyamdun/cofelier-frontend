import { paymentMethods } from "../config/payment-methods";
import type { PaymentMethod } from "../model/types";

// Способ оплаты плашками: одно касание, виден весь выбор сразу.
export function PaymentMethodPicker({
  value,
  onChange,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Чем оплатите</legend>
      <div className="grid grid-cols-2 gap-2">
        {paymentMethods.map((method) => (
          <label
            key={method.value}
            className="relative flex min-h-13 cursor-pointer flex-col justify-center rounded-xl border border-input bg-background px-4 py-1.5 has-checked:border-copper has-checked:bg-copper/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="paymentMethod"
              value={method.value}
              checked={value === method.value}
              onChange={() => onChange(method.value)}
              className="sr-only"
            />
            <span className="font-medium">{method.label}</span>
            {method.hint && (
              <span className="text-xs text-muted-foreground">
                {method.hint}
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
