import type { PickupSlot } from "../lib/pickup-slots";

// Время плашками в один ряд: выбрать — одно касание, а не список поверх экрана.
export function PickupPicker({ slots }: { slots: PickupSlot[] }) {
  const options = [{ value: "", label: "Как можно скорее" }, ...slots];
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">Когда зайдёте</legend>
      <div className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto row-fade px-4 pr-12 sm:mx-0 sm:flex-wrap sm:mask-none sm:px-0">
        {options.map((option, index) => (
          <label
            key={option.value}
            className="relative flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border border-input px-4 text-sm whitespace-nowrap has-checked:border-copper has-checked:bg-copper has-checked:text-charcoal has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="pickupAt"
              value={option.value}
              defaultChecked={index === 0}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
