import { HeroStage } from "@/components/hero/hero-stage";
import { NowPlayingBar } from "@/components/site/now-playing-bar";

// The providers and the toaster come from the root layout.
export default function StagePreviewPage() {
  return (
    <>
      <main>
        <HeroStage />
        {/* Room below the stage, so the now-playing bar can be tried. */}
        <div aria-hidden="true" className="h-[220vh]" />
      </main>
      <NowPlayingBar />
    </>
  );
}
