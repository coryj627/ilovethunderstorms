import CartClient from "@/app/cart/CartClient";

export const metadata = {
  title: "Cart | ILoveThunderStorms",
  description: "Review and checkout storm merch items in the demo cart flow."
};

export default function CartPage() {
  return <CartClient />;
}
