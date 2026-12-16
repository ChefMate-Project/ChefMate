"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  buildCartComparisonSummary,
  cleanIngredientSearchName,
  compareGroceryItem,
  findCatalogMatch,
  type CartComparisonSummary,
  type ComparedGroceryItem,
  type QuickCommerceStore,
} from "../lib/groceryCatalog";

export interface CartItem {
  id: string;
  name: string;
  rawIngredient: string;
  neededAmount?: string;
  quantity: number;
  sourceRecipe?: string;
  orderedOn?: QuickCommerceStore | null;
}

export interface AddCartItemInput {
  name: string;
  neededAmount?: string;
  sourceRecipe?: string;
  quantity?: number;
}

interface AiItemEstimate {
  packSize?: string;
  blinkitPrice?: number;
  zeptoPrice?: number;
  searchQuery?: string;
  category?: string;
}

interface CartContextValue {
  items: CartItem[];
  comparedItems: Array<ComparedGroceryItem & { cartItem: CartItem }>;
  summary: CartComparisonSummary;
  isComparingAi: boolean;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  pincode: string;
  setPincode: (pin: string) => void;
  isInCart: (ingredientName: string) => boolean;
  addItem: (input: AddCartItemInput) => void;
  addItems: (inputs: AddCartItemInput[]) => number;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  markItemOrdered: (id: string, store: QuickCommerceStore | null) => void;
  clearCart: () => void;
  toastMessage: string | null;
}

const STORAGE_KEY_CART = "chefmate_grocery_cart_v1";
const STORAGE_KEY_PINCODE = "chefmate_grocery_pincode_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function getCanonicalCartKey(rawName: string): string {
  const catalogMatch = findCatalogMatch(rawName);
  if (catalogMatch) return `cat:${catalogMatch.id}`;
  const clean = cleanIngredientSearchName(rawName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `custom:${clean || rawName.toLowerCase().trim()}`;
}

function extractNeededAmount(raw: string): string | undefined {
  const match = raw.match(
    /^\s*(?:~|approx\.?)?\s*(\d+(?:[.,/]\d+)?(?:\s*-\s*\d+)?\s*(?:kg|g|gm|gms|grams?|ml|l|ltr|tbsp|tsp|cups?|pcs?|pieces?|cloves?|bunch|pinch))\b/i
  );
  return match ? match[1].trim() : undefined;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [aiPriceMap, setAiPriceMap] = useState<Record<string, AiItemEstimate>>({});
  const [isComparingAi, setIsComparingAi] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [pincode, setPincodeState] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CART);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
      const savedPin = localStorage.getItem(STORAGE_KEY_PINCODE);
      if (savedPin) setPincodeState(savedPin);
    } catch {
      // ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY_CART, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items, hydrated]);

  const setPincode = useCallback((pin: string) => {
    const clean = pin.replace(/\D/g, "").slice(0, 6);
    setPincodeState(clean);
    try {
      localStorage.setItem(STORAGE_KEY_PINCODE, clean);
    } catch {
      // ignore
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const addItems = useCallback(
    (inputs: AddCartItemInput[]): number => {
      const valid = inputs.filter((i) => i && i.name.trim().length > 0);
      if (valid.length === 0) return 0;

      let addedCount = 0;
      setItems((prev) => {
        const next = [...prev];
        for (const input of valid) {
          const id = getCanonicalCartKey(input.name);
          const existingIdx = next.findIndex((item) => item.id === id);
          const cleanName = cleanIngredientSearchName(input.name);
          const catalogMatch = findCatalogMatch(input.name);
          const neededAmount = input.neededAmount || extractNeededAmount(input.name);

          if (existingIdx >= 0) {
            const existing = next[existingIdx];
            next[existingIdx] = {
              ...existing,
              neededAmount: neededAmount || existing.neededAmount,
              sourceRecipe: input.sourceRecipe || existing.sourceRecipe,
              orderedOn: null,
            };
          } else {
            addedCount += 1;
            next.push({
              id,
              name: catalogMatch ? catalogMatch.name : cleanName,
              rawIngredient: input.name.trim(),
              neededAmount,
              quantity: Math.max(1, input.quantity || 1),
              sourceRecipe: input.sourceRecipe,
              orderedOn: null,
            });
          }
        }
        return next;
      });

      if (valid.length === 1) {
        const clean = cleanIngredientSearchName(valid[0].name);
        showToast(
          addedCount > 0
            ? `Added "${clean}" to Grocery Cart`
            : `"${clean}" is already in Grocery Cart`
        );
      } else {
        showToast(`Cart updated (${valid.length} items ready to compare & order)`);
      }

      return addedCount;
    },
    [showToast]
  );

  const addItem = useCallback(
    (input: AddCartItemInput) => {
      addItems([input]);
    },
    [addItems]
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateQuantity = useCallback((id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(20, nextQty) };
        })
        .filter(Boolean) as CartItem[]
    );
  }, []);

  const markItemOrdered = useCallback(
    (id: string, store: QuickCommerceStore | null) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, orderedOn: store } : item))
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const isInCart = useCallback(
    (ingredientName: string) => {
      const id = getCanonicalCartKey(ingredientName);
      return items.some((item) => item.id === id);
    },
    [items]
  );

  // Fetch AI price estimates for unknown items not present in static catalog
  useEffect(() => {
    const unknownItems = items.filter(
      (item) =>
        !findCatalogMatch(item.rawIngredient || item.name) &&
        !aiPriceMap[item.id]
    );
    if (unknownItems.length === 0) return;

    let cancelled = false;
    setIsComparingAi(true);
    fetch("/api/grocery/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: unknownItems.map((i) => ({ name: i.name, quantity: i.quantity })),
        pincode,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.items)) return;
        setAiPriceMap((prev) => {
          const next = { ...prev };
          for (const compared of data.items as ComparedGroceryItem[]) {
            const id = getCanonicalCartKey(compared.name);
            next[id] = {
              packSize: compared.packSize,
              blinkitPrice: compared.blinkitUnitPrice,
              zeptoPrice: compared.zeptoUnitPrice,
              searchQuery: compared.searchQuery,
              category: compared.category,
            };
          }
          return next;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsComparingAi(false);
      });

    return () => {
      cancelled = true;
    };
  }, [items, aiPriceMap, pincode]);

  const comparedItems = useMemo(() => {
    return items.map((cartItem) => {
      const aiOverride = aiPriceMap[cartItem.id];
      const compared = compareGroceryItem(
        cartItem.rawIngredient || cartItem.name,
        cartItem.quantity,
        aiOverride
      );
      return { ...compared, cartItem };
    });
  }, [items, aiPriceMap]);

  const summary = useMemo(
    () => buildCartComparisonSummary(comparedItems),
    [comparedItems]
  );

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const toggleCart = useCallback(() => setIsCartOpen((v) => !v), []);

  return (
    <CartContext.Provider
      value={{
        items,
        comparedItems,
        summary,
        isComparingAi,
        isCartOpen,
        openCart,
        closeCart,
        toggleCart,
        pincode,
        setPincode,
        isInCart,
        addItem,
        addItems,
        removeItem,
        updateQuantity,
        markItemOrdered,
        clearCart,
        toastMessage,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
