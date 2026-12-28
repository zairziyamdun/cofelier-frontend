import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { cup } from "@/shared/images";
import { StudioMain } from "@/shared/ui/studio-main";

export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <StudioMain className="md:flex md:min-h-svh md:items-center md:justify-between md:gap-16">
      {/* На телефоне картинки нет: сразу форма. */}
      <Image
        src={cup}
        alt=""
        sizes="28rem"
        className="hidden w-2/5 max-w-md md:block"
      />
      <div className="mx-auto w-full max-w-md md:mx-0">
        <h1 className="font-heading text-5xl leading-none tracking-tight">
          {title}
        </h1>
        <p className="mt-3 mb-6 text-muted-foreground">{description}</p>
        <div className="rounded-2xl bg-card p-4 sm:p-6">{children}</div>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          Просто хотите кофе?{" "}
          <Link
            href="/menu"
            className="inline-flex min-h-11 items-center text-copper underline-offset-4 hover:underline"
          >
            Закажите без аккаунта
          </Link>
        </p>
      </div>
    </StudioMain>
  );
}
