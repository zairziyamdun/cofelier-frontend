import { ACTIVE_STATUSES, type OrderStatus } from "@/entities/order";
import { cn } from "@/shared/lib/utils";

const labels = ["Оплачен", "Принят", "Готовим", "Готов"];

// Где заказ сейчас: четыре шага от оплаты до готовности.
export function OrderSteps({ status }: { status: OrderStatus }) {
  const current = ACTIVE_STATUSES.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {labels.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? "step" : undefined}
          className={cn(
            "flex flex-col gap-2 text-center text-xs sm:text-sm",
            index <= current ? "text-foreground" : "text-muted-foreground",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-1 rounded-full",
              index <= current ? "bg-copper" : "bg-border",
            )}
          />
          {label}
        </li>
      ))}
    </ol>
  );
}
