import { type ReactNode, Suspense } from "react";

import { CartBar } from "@/features/cart";
import { Footer } from "@/widgets/footer";
import { Header } from "@/widgets/header";

// Каркас публичного сайта — группа роутинга (site).
export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      {children}
      {/* Полоса смотрит на адрес, а на /order/[token] он известен только при запросе. */}
      <Suspense fallback={null}>
        <CartBar />
      </Suspense>
      <Footer />
    </>
  );
}
