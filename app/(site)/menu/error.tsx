"use client";

import { useQueryRetry } from "@/shared/api";
import { ErrorState } from "@/shared/ui/error-state";

export default function MenuErrorBoundary({ retry }: { retry: () => void }) {
  const onRetry = useQueryRetry(retry);
  // dark: фон сайта тёмный и без StudioMain, а свой <main> уже есть внутри.
  return (
    <div className="dark flex flex-1 flex-col text-foreground">
      <ErrorState title="Не получилось загрузить меню" onRetry={onRetry} />
    </div>
  );
}
