"use client";

import { useCart } from "@/components/playback/cart-provider";
import { Button } from "@/components/ui/button";

export function AddToCart() {
  const { count, add } = useCart();
  return (
    <Button variant="outline" onClick={() => add("test")}>
      Додати в кошик ({count})
    </Button>
  );
}
