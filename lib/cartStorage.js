const MAX_CART_ITEM_QTY = 25;

/**
 * Normalize arbitrary cart-like input into a safe `{ [productId]: qty }` object.
 * Unknown product ids and invalid quantities are discarded.
 */
export function normalizeCart(rawCart, validProductIds) {
  const validIds = validProductIds instanceof Set ? validProductIds : new Set(validProductIds || []);
  if (!rawCart || typeof rawCart !== "object" || Array.isArray(rawCart)) {
    return {};
  }

  const normalized = {};
  for (const [productId, rawQty] of Object.entries(rawCart)) {
    if (!validIds.has(productId)) {
      continue;
    }

    const qty = Number(rawQty);
    if (!Number.isFinite(qty) || qty <= 0) {
      continue;
    }

    normalized[productId] = Math.min(MAX_CART_ITEM_QTY, Math.floor(qty));
  }

  return normalized;
}

export function readCartFromStorage(storageKey, validProductIds) {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : {};
    return normalizeCart(parsed, validProductIds);
  } catch {
    return {};
  }
}

export function writeCartToStorage(storageKey, cart) {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(cart));
    return true;
  } catch {
    return false;
  }
}

export function createDemoOrderId(prefix = "ILTS") {
  const suffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : String(100000 + Math.floor(Math.random() * 900000));
  return `${prefix}-${suffix}`;
}
