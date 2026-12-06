"use client";

import { ShoppingBagIcon } from "@phosphor-icons/react";
import { useId } from "react";
import { useCart } from "@/components/playback/cart-provider";
import { account } from "@/data/site";
import { externalProps, iconLink } from "./styles";

export function CartLink() {
  const { count } = useCart();
  const badgeId = useId();

  return (
    <a
      href={account.cart}
      {...externalProps}
      aria-label="Кошик"
      aria-describedby={count > 0 ? badgeId : undefined}
      className={iconLink}
    >
      <ShoppingBagIcon size={22} weight="light" aria-hidden="true" />
      {count > 0 && (
        <span
          id={badgeId}
          className="absolute top-1.5 left-[28px] flex h-4 min-w-4 items-center justify-center bg-foreground px-1 font-mono text-[10px] leading-none font-medium text-background"
        >
          {count}
        </span>
      )}
    </a>
  );
}
