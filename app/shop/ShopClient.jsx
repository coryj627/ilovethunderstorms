"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

const products = [
  {
    id: "storm-shirt",
    name: "Thunder Chaser Shirt",
    category: "Apparel",
    price: 29,
    image: "/assets/images/products/storm-shirt.png",
    alt: "Navy thunder chaser t-shirt with a yellow lightning bolt graphic.",
    description: "Soft cotton tee for porch-storm appreciation and dramatic sky selfies."
  },
  {
    id: "storm-hat",
    name: "Storm Signal Hat",
    category: "Apparel",
    price: 24,
    image: "/assets/images/products/storm-hat.png",
    alt: "Charcoal baseball cap with a blue electric arc icon.",
    description: "Curved-brim cap for keeping rain off your face while counting thunder seconds."
  },
  {
    id: "storm-hoodie",
    name: "Night Front Hoodie",
    category: "Apparel",
    price: 64,
    image: "/assets/images/products/storm-hoodie.png",
    alt: "Black hoodie featuring a glowing storm cloud and lightning graphic.",
    description: "Heavyweight hoodie for chilly storm evenings and ambitious weather puns."
  },
  {
    id: "lightning-rod",
    name: "Home Lightning Rod Kit",
    category: "Gear",
    price: 129,
    image: "/assets/images/products/lightning-rod.png",
    alt: "Silver lightning rod kit with grounding cable and mounting plate.",
    description: "Demonstration-only safety hardware concept for your storm-lab aesthetic."
  }
];

const storageKey = "ilts-cart";
const formatCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

const initialQuantities = products.reduce((acc, product) => {
  acc[product.id] = 1;
  return acc;
}, {});

export default function ShopClient() {
  const router = useRouter();
  const [cart, setCart] = useState({});
  const [quantities, setQuantities] = useState(initialQuantities);
  const [mounted, setMounted] = useState(false);
  const [announcement, setAnnouncement] = useState("Your cart is currently empty.");

  useEffect(() => {
    setMounted(true);

    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === "object") {
        setCart(parsed);
      }
    } catch {
      setCart({});
    }
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    localStorage.setItem(storageKey, JSON.stringify(cart));
  }, [cart, mounted]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([productId, qty]) => {
        const product = products.find((entry) => entry.id === productId);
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

  const subtotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.lineTotal, 0), [cartItems]);

  useEffect(() => {
    const itemCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
    if (!itemCount) {
      setAnnouncement("Your cart is currently empty.");
      return;
    }

    setAnnouncement(`${itemCount} item${itemCount === 1 ? "" : "s"} in cart.`);
  }, [cartItems]);

  const addToCart = (productId) => {
    const desiredQty = Number(quantities[productId] || 1);
    const normalizedQty = Number.isFinite(desiredQty) ? Math.min(10, Math.max(1, desiredQty)) : 1;

    setCart((prev) => ({
      ...prev,
      [productId]: Math.min(25, (prev[productId] || 0) + normalizedQty)
    }));

    setQuantities((prev) => ({ ...prev, [productId]: 1 }));
  };

  const setItemQuantity = (productId, nextQty) => {
    setCart((prev) => {
      const nextCart = { ...prev };

      if (nextQty <= 0) {
        delete nextCart[productId];
      } else {
        nextCart[productId] = Math.min(25, nextQty);
      }

      return nextCart;
    });
  };

  const checkout = () => {
    if (!cartItems.length) {
      setAnnouncement("Add at least one item before checking out.");
      return;
    }

    const preview = {
      orderId: `ILTS-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      items: cartItems,
      total: subtotal
    };

    sessionStorage.setItem("ilts-order-preview", JSON.stringify(preview));
    setCart({});
    router.push("/order-confirmation");
  };

  return (
    <>
      <header className="page-intro">
        <p className="kicker">Ecommerce demo</p>
        <h1>Storm merch and lightning gear</h1>
        <p>
          Add items to cart, modify quantities, and test a complete checkout path. Orders are simulated only and are
          never transmitted or stored on a server.
        </p>
      </header>

      <section className="shop-layout">
        <section aria-labelledby="products-title">
          <div className="section-head">
            <h2 id="products-title">Products</h2>
            <span className="badge">Generated art included</span>
          </div>

          <div className="grid grid-4">
            {products.map((product) => (
              <article key={product.id} className="card product-card">
                <Image src={product.image} alt={product.alt} width={900} height={900} />
                <div className="stack">
                  <div>
                    <p className="badge">{product.category}</p>
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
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

        <aside className="panel card cart-panel" aria-labelledby="cart-title">
          <h2 id="cart-title">Cart</h2>
          <p className="small" aria-live="polite">
            {announcement}
          </p>

          {cartItems.length ? (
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
          ) : (
            <ul className="cart-items">
              <li className="small">No items added yet.</li>
            </ul>
          )}

          <p className="cart-total">Subtotal: {formatCurrency.format(subtotal)}</p>
          <button className="primary" type="button" onClick={checkout} disabled={!cartItems.length}>
            Checkout
          </button>
          <p className="small">Checkout redirects to a confirmation page and does not process payment.</p>
        </aside>
      </section>
    </>
  );
}
