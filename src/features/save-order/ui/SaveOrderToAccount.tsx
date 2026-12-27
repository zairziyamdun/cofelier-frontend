"use client";

import Link from "next/link";

import { isStaff, useCurrentUser } from "@/entities/user";
import { Button } from "@/shared/ui/button";
import { FormError } from "@/shared/ui/input";

import { useSaveOrder } from "../api/use-save-order";

// Аккаунт — по желанию и после заказа, а не на пути к нему.
export function SaveOrderToAccount({ token }: { token: string }) {
  const { data: user, isPending } = useCurrentUser();
  const save = useSaveOrder(token);

  if (isPending || (user && isStaff(user.role))) return null;

  if (!user) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        Хотите видеть историю на всех устройствах?{" "}
        <Link
          href={`/register?next=${encodeURIComponent(`/order/${token}`)}`}
          className="text-copper underline-offset-4 hover:underline"
        >
          Создать аккаунт
        </Link>
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        className="min-h-11"
        disabled={save.isPending}
        onClick={() => save.mutate()}
      >
        Сохранить заказ в мой аккаунт
      </Button>
      <FormError error={save.error} />
    </div>
  );
}
