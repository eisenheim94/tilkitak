"use client";

import { CartProvider, useCart } from "@/components/playback/cart-provider";
import { PlaybackProvider, usePlayback } from "@/components/playback/playback-provider";
import { SpotifyEmbedSlot } from "@/components/playback/spotify-embed-slot";
import { useElapsedMs } from "@/components/playback/use-elapsed";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { cascadeReleases } from "@/data/products";

function Harness() {
  const pb = usePlayback();
  const cart = useCart();
  const elapsed = useElapsedMs();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-wrap gap-2">
        {cascadeReleases.map((p) => (
          <Button key={p.slug} variant="outline" data-testid={`select-${p.slug}`} onClick={() => pb.select(p.slug)}>
            {p.artist ? `${p.artist} ${p.title}` : p.title}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={pb.back} data-testid="back">Back</Button>
        <Button onClick={pb.togglePlay} data-testid="play">Play</Button>
        <Button onClick={pb.prev} data-testid="prev" disabled={!pb.canPrev}>Prev</Button>
        <Button onClick={pb.next} data-testid="next" disabled={!pb.canNext}>Next</Button>
        <Button onClick={() => cart.add(pb.state.slug ?? "none")} data-testid="cart">Cart {cart.count}</Button>
      </div>
      <SpotifyEmbedSlot />
      <pre data-testid="state" className="overflow-x-auto font-mono text-xs text-muted">
        {JSON.stringify({ state: pb.state, mode: pb.mode, lcdMessage: pb.lcdMessage, elapsedMs: elapsed }, null, 2)}
      </pre>
    </main>
  );
}

export default function PlaybackPreviewPage() {
  return (
    <PlaybackProvider>
      <CartProvider>
        <Harness />
        <Toaster />
      </CartProvider>
    </PlaybackProvider>
  );
}
