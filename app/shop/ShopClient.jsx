"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SHOP_PRODUCTS } from "@/data/shopProducts";
import { normalizeCart, readCartFromStorage, writeCartToStorage } from "@/lib/cartStorage";

const storageKey = "ilts-cart";
const formatCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

const initialQuantities = SHOP_PRODUCTS.reduce((acc, product) => {
  acc[product.id] = 1;
  return acc;
}, {});

const productIds = new Set(SHOP_PRODUCTS.map((product) => product.id));
const productsById = Object.fromEntries(SHOP_PRODUCTS.map((product) => [product.id, product]));

export default function ShopClient() {
  const [cart, setCart] = useState({});
  const [quantities, setQuantities] = useState(initialQuantities);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const popoverRef = useRef(null);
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

  useEffect(() => {
    if (!isPopoverOpen) {
      return;
    }

    const onWindowPointerDown = (event) => {
      if (!popoverRef.current?.contains(event.target)) {
        setIsPopoverOpen(false);
      }
    };

    const onWindowKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsPopoverOpen(false);
      }
    };

    window.addEventListener("pointerdown", onWindowPointerDown);
    window.addEventListener("keydown", onWindowKeyDown);

    return () => {
      window.removeEventListener("pointerdown", onWindowPointerDown);
      window.removeEventListener("keydown", onWindowKeyDown);
    };
  }, [isPopoverOpen]);

  const addToCart = (productId) => {
    const desiredQty = Number(quantities[productId] || 1);
    const normalizedQty = Number.isFinite(desiredQty) ? Math.min(10, Math.max(1, desiredQty)) : 1;

    setCart((prev) => ({
      ...prev,
      [productId]: Math.min(25, (prev[productId] || 0) + normalizedQty)
    }));

    setQuantities((prev) => ({ ...prev, [productId]: 1 }));
  };

  return (
    <>
      <header className="page-intro">
        <p className="kicker">Shop demo</p>
        <h1>Storm merch and lightning gear</h1>
        <p>
          Add items to cart, open the cart popover, and continue to a dedicated cart page for checkout. Orders are
          simulated only and are never transmitted or stored on a server.
        </p>
      </header>

      <section className="section" aria-labelledby="products-title">
        <div className="section-head shop-toolbar">
          <h2 id="products-title">Products</h2>

          <div className="shop-toolbar-actions">
            <span className="badge">AI Generated Images</span>

            <div className="cart-popover-wrap" ref={popoverRef}>
              <button
                type="button"
                className="secondary cart-popover-toggle"
                aria-expanded={isPopoverOpen}
                aria-controls="shop-cart-popover"
                onClick={() => setIsPopoverOpen((prev) => !prev)}
              >
                Cart ({itemCount})
              </button>

              {isPopoverOpen ? (
                <aside className="cart-popover panel card" id="shop-cart-popover" aria-label="Cart preview">
                  <p className="small" aria-live="polite">
                    {announcement}
                  </p>

                  {cartItems.length ? (
                    <ul className="cart-preview-list">
                      {cartItems.map((item) => (
                        <li key={item.id} className="cart-preview-item">
                          <span>
                            {item.qty} × {item.name}
                          </span>
                          <strong>{formatCurrency.format(item.lineTotal)}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="small">No items added yet.</p>
                  )}

                  <p className="cart-total">Subtotal: {formatCurrency.format(subtotal)}</p>

                  <div className="inline-actions compact-actions">
                    <Link className="button-link primary" href="/cart" onClick={() => setIsPopoverOpen(false)}>
                      Open cart page
                    </Link>
                  </div>
                </aside>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid grid-4">
          {SHOP_PRODUCTS.map((product) => (
            <article key={product.id} className="card product-card">
              <Image src={product.image} alt={product.alt} width={900} height={900} />
              <div className="stack">
                <div>
                  <div className="product-badges">
                    <p className="badge">{product.category}</p>
                    {product.badge && <p className="badge badge-highlight">{product.badge}</p>}
                  </div>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  {product.details && (
                    <ul className="product-details">
                      {product.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  )}
                  <p className="price">{formatCurrency.format(product.price)}</p>
                </div>
                <div className="field">
                  <label htmlFor={`qty-${product.id}`}>Quantity</label>
                  <input
                    id={`qty-${product.id}`}
                    type="number"
                    min="1"
                    max="10"
                    inputMode="numeric"
                    value={quantities[product.id]}
                    onChange={(event) =>
                      setQuantities((prev) => ({
                        ...prev,
                        [product.id]: event.target.value
                      }))
                    }
                  />
                </div>
                <button className="primary" type="button" onClick={() => addToCart(product.id)}>
                  Add to cart
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
