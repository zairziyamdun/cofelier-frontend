import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { connection } from "next/server";
import { Suspense } from "react";

import { publicMenuQueryOptions } from "@/entities/menu-item";
import { getQueryClient } from "@/shared/api";
import { StudioMain } from "@/shared/ui/studio-main";
import { MenuListSkeleton } from "@/widgets/menu-list";

import { MenuScreen } from "./MenuScreen";

export function MenuPage() {
  return (
    <StudioMain>
      <header className="mb-5 md:mb-8">
        <h1 className="font-heading text-5xl leading-none tracking-tight md:text-7xl">
          Меню
        </h1>
        <p className="mt-3 text-muted-foreground md:text-lg">
          Обжариваем сами, варим при вас. Заказ — без регистрации.
        </p>
      </header>
      <Suspense fallback={<MenuListSkeleton />}>
        <MenuData />
      </Suspense>
    </StudioMain>
  );
}

// Меню грузится на сервере при каждом запросе и передаётся в кеш TanStack Query.
async function MenuData() {
  // Без этого Next попробует запросить API во время сборки (cacheComponents).
  await connection();
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(publicMenuQueryOptions());

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <MenuScreen />
    </HydrationBoundary>
  );
}
