import {
  type MenuItem,
  type ModifierDetail,
  modifierDetails,
  MenuPhotoImage,
} from "@/entities/menu-item";
import { type CartLine, QuantityStepper } from "@/features/cart";
import { formatPrice } from "@/shared/lib/format-price";
import { cn } from "@/shared/lib/utils";

// Меню не загрузилось — групп не знаем, показываем хотя бы сами отличия.
function lineDetails(
  line: CartLine,
  item: MenuItem | undefined,
): ModifierDetail[] {
  if (item) {
    return modifierDetails(
      item,
      new Map(line.modifiers.map((mod) => [mod.optionId, mod.quantity])),
    );
  }
  const changed = line.modifiers.filter(({ isDefault }) => !isDefault);
  if (changed.length === 0) return [];
  return [
    {
      group: "Добавки",
      value: changed.map(({ label }) => label).join(", "),
      price: 0,
      isDefault: false,
    },
  ];
}

export function CartLineRow({
  line,
  item,
  onEdit,
}: {
  line: CartLine;
  item: MenuItem | undefined;
  onEdit: () => void;
}) {
  const details = lineDetails(line, item);
  const editable = item?.isAvailable && item.modifierGroups.length > 0;
  return (
    <li className="flex gap-3 sm:gap-5">
      <div className="relative h-24 w-16 shrink-0 drink-glow sm:h-32 sm:w-24">
        <MenuPhotoImage
          photo={item?.photos[0]}
          alt=""
          sizes="6rem"
          className="bg-transparent"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-heading text-xl leading-snug break-words">
              {line.name}
            </p>
            {item?.portion && (
              <p className="text-sm text-muted-foreground">{item.portion}</p>
            )}
          </div>
          {editable && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Изменить добавки: ${line.name}`}
              className="-mt-2 min-h-11 shrink-0 text-sm text-copper underline-offset-4 hover:underline"
            >
              Изменить
            </button>
          )}
        </div>
        {details.length > 0 && (
          <dl className="mt-2 flex flex-col gap-1 text-sm">
            {details.map((detail) => (
              <div
                key={detail.group}
                className={cn(
                  "flex gap-1.5",
                  // Обычный состав — тише, то, что гость выбрал сам, — ярче.
                  detail.isDefault && "text-muted-foreground",
                )}
              >
                <dt className="shrink-0 text-muted-foreground">
                  {detail.group}:
                </dt>
                <dd className="min-w-0 flex-1 break-words">{detail.value}</dd>
                {detail.price > 0 && (
                  <dd className="shrink-0 text-muted-foreground">
                    +{formatPrice(detail.price)}
                  </dd>
                )}
              </div>
            ))}
          </dl>
        )}
        <div className="mt-3 flex items-center justify-between gap-3">
          <QuantityStepper
            compact
            removable
            lineKey={line.key}
            name={line.name}
            quantity={line.quantity}
          />
          <p className="text-right whitespace-nowrap">
            <span className="block text-lg leading-tight font-semibold">
              {formatPrice(line.price * line.quantity)}
            </span>
            {line.quantity > 1 && (
              <span className="text-sm text-muted-foreground">
                {line.quantity} × {formatPrice(line.price)}
              </span>
            )}
          </p>
        </div>
      </div>
    </li>
  );
}
