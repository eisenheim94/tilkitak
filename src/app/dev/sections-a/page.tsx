"use client";

import { CartProvider } from "@/components/playback/cart-provider";
import { PlaybackProvider, usePlayback } from "@/components/playback/playback-provider";
import { Formats } from "@/components/sections/formats";
import { NewArrivals } from "@/components/sections/new-arrivals";
import { Toaster } from "@/components/ui/sonner";

// There is no hero on this route, so a click on «Слухати» has no #stage to scroll to.
// The readout shows that select() still ran.
function Readout() {
  const { state } = usePlayback();
  return (
    <pre data-testid="readout" className="mx-auto max-w-7xl px-5 pb-12 font-mono text-xs text-muted md:px-8">
      {JSON.stringify({ view: state.view, slug: state.slug }, null, 2)}
    </pre>
  );
}

export default function SectionsAPreviewPage() {
  return (
    <PlaybackProvider>
      <CartProvider>
        <main>
          <Formats />
          <NewArrivals />
          <Readout />
        </main>
        <Toaster />
      </CartProvider>
    </PlaybackProvider>
  );
}
