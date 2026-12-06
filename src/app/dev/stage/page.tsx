import { HeroStage } from "@/components/hero/hero-stage";
import { CartProvider } from "@/components/playback/cart-provider";
import { PlaybackProvider } from "@/components/playback/playback-provider";
import { Toaster } from "@/components/ui/sonner";

export default function StagePreviewPage() {
  return (
    <PlaybackProvider>
      <CartProvider>
        <main>
          <HeroStage />
        </main>
        <Toaster />
      </CartProvider>
    </PlaybackProvider>
  );
}
