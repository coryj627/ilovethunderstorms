"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useState } from "react";
import { browser } from "react-dom";

const formatCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

const previewStorageKey = "ilts-order-preview";

const normalizePreview = (rawPreview) => {
  if (!rawPreview || typeof rawPreview !== "object" || !Array.isArray(rawPreview.items)) {
    return null;
  }

  const items = rawPreview.items
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      id: String(item.id || ""),
      name: String(item.name || "Unknown item"),
      qty: Math.max(1, Number(item.qty) || 1),
      lineTotal: Math.max(0, Number(item.lineTotal) || 0)
    }));

  return {
    orderId: typeof rawPreview.orderId === "string" && rawPreview.orderId.trim() ? rawPreview.orderId : "ILTS-DEMO",
    total: Math.max(0, Number(rawPreview.total) || 0),
    items
  };
};

// Reads the demo order handed over by the cart checkout. sessionStorage only exists
// in the browser, so this runs in a lazy state initializer of a browser-only component.
const readStoredPreview = () => {
  try {
    const raw = sessionStorage.getItem(previewStorageKey);
    const parsed = raw ? JSON.parse(raw) : null;
    return { preview: normalizePreview(parsed), consumed: true };
  } catch {
    return { preview: null, consumed: false };
  }
};

function OrderDetails() {
  use(browser("The demo order preview is stored in sessionStorage."));
  const [{ preview, consumed }] = useState(readStoredPreview);

  useEffect(() => {
    if (!consumed) {
      return;
    }

    try {
      sessionStorage.removeItem(previewStorageKey);
    } catch {
      // Storage unavailable; nothing to clean up.
    }
  }, [consumed]);

  return preview ? (
    <div className="stack">
      <p>
        <strong>Order ID:</strong> {preview.orderId}
      </p>
      <p>
        <strong>Estimated dispatch:</strong> within 3 to 5 metaphorical rain clouds.
      </p>
      <p>
        <strong>Items:</strong>
      </p>
      <div style={{ maxHeight: '60px', overflow: 'auto' }}>
        <ul className="order-list">
          {preview.items.map((item) => (
            <li key={item.id}>
              {item.qty} × {item.name} ({formatCurrency.format(item.lineTotal)})
            </li>
          ))}
        </ul>
      </div>
      <p>
        <strong>Total:</strong> {formatCurrency.format(preview.total || 0)}
      </p>
    </div>
  ) : (
    <div className="stack">
      <p>
        <strong>Order ID:</strong> No active cart
      </p>
      <p>It looks like you landed here directly. Visit the shop to place a demo order.</p>
      <p>
        <strong>Total:</strong> $0.00
      </p>
    </div>
  );
}

export default function OrderConfirmationClient() {
  return (
    <article className="panel success-panel">
      <p className="kicker">Checkout complete</p>
      <h1>Order submitted (demo mode)</h1>
      <p>
        Your order has been queued in the Thunder Fulfillment Imagination Engine. No payment, shipping, or data
        storage happened.
      </p>

      <Suspense fallback={<p>Loading order details...</p>}>
        <OrderDetails />
      </Suspense>

      <hr />

      <div className="inline-actions">
        <Link className="button-link primary" href="/shop">
          Back to shop
        </Link>
        <Link className="button-link secondary" href="/stats">
          View
        </Link>
      </div>
    </article>
  );
}
