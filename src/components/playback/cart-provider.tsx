"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { toast } from "sonner";

interface CartApi {
  count: number;
  add(slug: string): void;
}

const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>([]);

  const add = useCallback((slug: string) => {
    setSlugs((prev) => [...prev, slug]);
    toast("Додано в кошик");
  }, []);

  const value = useMemo<CartApi>(() => ({ count: slugs.length, add }), [slugs.length, add]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
