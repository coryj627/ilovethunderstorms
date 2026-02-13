"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { SHOP_PRODUCTS } from "@/data/shopProducts";
import {
  createDemoOrderId,
  normalizeCart,
  readCartFromStorage,
  writeCartToStorage
} from "@/lib/cartStorage";

const storageKey = "ilts-cart";
const formatCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

const productIds = new Set(SHOP_PRODUCTS.map((product) => product.id));
const productsById = Object.fromEntries(SHOP_PRODUCTS.map((product) => [product.id, product]));

export default function CartClient() {
  const router = useRouter();
  const [cart, setCart] = useState({});
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setCart(readCartFromStorage(storageKey, productIds));
      hasHydratedRef.current = true;
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (!hasHydratedRef.current) {
      return;
    }

    writeCartToStorage(storageKey, normalizeCart(cart, productIds));
  }, [cart]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([productId, qty]) => {
        const product = productsById[productId];
        if (!product || qty <= 0) {
          return null;
        }

        return {
          ...product,
          qty,
          lineTotal: qty * product.price
        };
      })
      .filter(Boolean);
  }, [cart]);

  const itemCount = useMemo(() => cartItems.reduce((sum, item) => sum + item.qty, 0), [cartItems]);
  const subtotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.lineTotal, 0), [cartItems]);
  const announcement = useMemo(
    () => (itemCount ? `${itemCount} item${itemCount === 1 ? "" : "s"} in cart.` : "Your cart is currently empty."),
    [itemCount]
  );

  const setItemQuantity = (productId, nextQty) => {
    const normalizedQty = Number.isFinite(nextQty) ? Math.floor(nextQty) : 0;
    setCart((prev) => {
      const nextCart = { ...prev };

      if (normalizedQty <= 0) {
        delete nextCart[productId];
      } else {
        nextCart[productId] = Math.min(25, normalizedQty);
      }

      return nextCart;
    });
  };

  const clearCart = () => {
    setCart({});
  };

  const checkout = () => {
    if (!cartItems.length) {
      return;
    }

    const preview = {
      orderId: createDemoOrderId("ILTS"),
      createdAt: new Date().toISOString(),
      items: cartItems,
      total: subtotal
    };

    try {
      sessionStorage.setItem("ilts-order-preview", JSON.stringify(preview));
    } catch {
      // Continue to confirmation page even if storage is unavailable.
    }
    setCart({});
    router.push("/order-confirmation");
  };

  return (
    <>
      <header className="page-intro">
        <p className="kicker">Cart</p>
        <h1>Your storm cart</h1>
        <p>Review quantities, update items, and complete the simulated checkout flow.</p>
      </header>

      <section className="panel card cart-page" aria-labelledby="cart-title">
        <h2 id="cart-title">Cart details</h2>
        <p className="small" aria-live="polite">
          {announcement}
        </p>

        {cartItems.length ? (
          <>
            <ul className="cart-items">
              {cartItems.map((item) => (
                <li key={item.id} className="cart-item">
                  <div>
                    <h4>{item.name}</h4>
                    <p className="small">{formatCurrency.format(item.price)} each</p>
                    <div className="qty-controls" aria-label={`Quantity controls for ${item.name}`}>
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => setItemQuantity(item.id, item.qty - 1)}
                      >
                        -
                      </button>
                      <span aria-live="polite">{item.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => setItemQuantity(item.id, item.qty + 1)}
                      >
                        +
                      </button>
                      <button type="button" aria-label={`Remove ${item.name}`} onClick={() => setItemQuantity(item.id, 0)}>
                        Remove
                      </button>
                    </div>
                  </div>
                  <p>
                    <strong>{formatCurrency.format(item.lineTotal)}</strong>
                  </p>
                </li>
              ))}
            </ul>

            <p className="cart-total">Subtotal: {formatCurrency.format(subtotal)}</p>

            <div className="inline-actions compact-actions">
              <button className="primary" type="button" onClick={checkout}>
                Checkout
              </button>
              <button className="secondary" type="button" onClick={clearCart}>
                Clear cart
              </button>
              <Link className="button-link secondary" href="/shop">
                Continue shopping
              </Link>
            </div>

            <p className="small">Checkout redirects to a confirmation page and does not process payment.</p>
          </>
        ) : (
          <div className="stack">
            <p className="small">No items added yet.</p>
            <div className="inline-actions compact-actions">
              <Link className="button-link primary" href="/shop">
                Browse products
              </Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
