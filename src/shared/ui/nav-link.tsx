"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense } from "react";

import { cn } from "@/shared/lib/utils";

type NavLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  activeClassName?: string;
  // exact — подсвечивать только на самом адресе, без вложенных (/admin).
  exact?: boolean;
};

// Клиентская ссылка ради подсветки текущего раздела и aria-current. На адресах
// с параметром (/order/[token]) путь при пререндере неизвестен (cacheComponents):
// до него — та же ссылка без подсветки.
export function NavLink(props: NavLinkProps) {
  const { href, className, children } = props;
  return (
    <Suspense
      fallback={
        <Link href={href} className={className}>
          {children}
        </Link>
      }
    >
      <ActiveNavLink {...props} />
    </Suspense>
  );
}

function ActiveNavLink({
  href,
  children,
  className,
  activeClassName = "text-copper",
  exact = false,
}: NavLinkProps) {
  const pathname = usePathname();
  const isActive = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(className, isActive && activeClassName)}
    >
      {children}
    </Link>
  );
}
