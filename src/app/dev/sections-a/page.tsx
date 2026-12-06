"use client";

import { usePlayback } from "@/components/playback/playback-provider";
import { Formats } from "@/components/sections/formats";
import { NewArrivals } from "@/components/sections/new-arrivals";

// There is no hero on this route, so a click on «Слухати» has no #stage to scroll to.
// The readout shows that select() still ran.
function Readout() {
  const { state } = usePlayback();
  return (
    <pre data-testid="readout" className="container-page pb-12 font-mono text-xs text-muted">
      {JSON.stringify({ view: state.view, slug: state.slug }, null, 2)}
    </pre>
  );
}

export default function SectionsAPreviewPage() {
  return (
    <main>
      <Formats />
      <NewArrivals />
      <Readout />
    </main>
  );
}
