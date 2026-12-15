"use client";

import { useCallback, useSyncExternalStore } from "react";
import { normalizeCart, readCartFromStorage, writeCartToStorage } from "@/lib/cartStorage";

const EMPTY_CART = Object.freeze({});

// In-memory cart per storage key. It is seeded from localStorage the first time a
// mounted component reads it and dropped when the last subscriber unmounts, so each
// page mount re-reads storage (matching the previous read-on-mount behaviour) without
// calling setState inside an effect.
const carts = new Map();
const listeners = new Map();

function getListeners(storageKey) {
  if (!listeners.has(storageKey)) {
    listeners.set(storageKey, new Set());
  }
  return listeners.get(storageKey);
}

function getCart(storageKey, validProductIds) {
  if (!carts.has(storageKey)) {
    carts.set(storageKey, readCartFromStorage(storageKey, validProductIds));
  }
  return carts.get(storageKey);
}

/**
 * Cart state backed by localStorage.
 *
 * Server render and hydration use an empty cart, then the stored cart is applied
 * before paint. Updates keep the in-memory value as given and write the normalized
 * cart to storage, exactly as the previous useState + effects implementation did.
 */
export function useStoredCart(storageKey, validProductIds) {
  const subscribe = useCallback(
    (onChange) => {
      const keyListeners = getListeners(storageKey);
      if (!keyListeners.size) {
        // First mount: write the normalized stored cart back, as before.
        writeCartToStorage(storageKey, normalizeCart(getCart(storageKey, validProductIds), validProductIds));
      }
      keyListeners.add(onChange);
      return () => {
        keyListeners.delete(onChange);
        if (!keyListeners.size) {
          carts.delete(storageKey);
        }
      };
    },
    [storageKey, validProductIds]
  );

  const getSnapshot = useCallback(() => getCart(storageKey, validProductIds), [storageKey, validProductIds]);

  const cart = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_CART);

  const setCart = useCallback(
    (update) => {
      const prev = getCart(storageKey, validProductIds);
      const next = typeof update === "function" ? update(prev) : update;
      carts.set(storageKey, next);
      writeCartToStorage(storageKey, normalizeCart(next, validProductIds));
      getListeners(storageKey).forEach((listener) => listener());
    },
    [storageKey, validProductIds]
  );

  return [cart, setCart];
}
