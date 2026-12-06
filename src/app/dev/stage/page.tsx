import { HeroStage } from "@/components/hero/hero-stage";
import { CartProvider } from "@/components/playback/cart-provider";
import { PlaybackProvider } from "@/components/playback/playback-provider";
import { NowPlayingBar } from "@/components/site/now-playing-bar";
import { Toaster } from "@/components/ui/sonner";

export default function StagePreviewPage() {
  return (
    <PlaybackProvider>
      <CartProvider>
        <main>
          <HeroStage />
          {/* Room below the stage, so the now-playing bar can be tried. */}
          <div aria-hidden="true" className="h-[220vh]" />
        </main>
        <NowPlayingBar />
        <Toaster />
      </CartProvider>
    </PlaybackProvider>
  );
}
