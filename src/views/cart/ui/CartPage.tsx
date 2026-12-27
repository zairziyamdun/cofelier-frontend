import { CartPanel } from "@/widgets/cart-panel";
import { DeviceOrders } from "@/widgets/device-orders";

export function CartPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
      <h1 className="mb-8 font-heading text-4xl md:text-5xl">Корзина</h1>
      <div className="flex flex-col gap-12">
        <CartPanel />
        <DeviceOrders />
      </div>
    </main>
  );
}
