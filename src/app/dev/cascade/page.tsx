import DiscCascadeCarousel from "@/components/ui/disc-cascade-carousel";
import { cascadeReleases } from "@/data/products";

const display = "var(--font-display), ui-sans-serif, system-ui, sans-serif";
const sans = "var(--font-onest), ui-sans-serif, system-ui, sans-serif";

const items = cascadeReleases.map((p) => ({
  title: p.title,
  src: p.cover,
  labelFocus: p.labelFocus,
}));

export default function CascadePreviewPage() {
  return (
    <main>
      <DiscCascadeCarousel
        items={items}
        height="calc(100dvh - 68px)"
        loop
        autoplay={0}
        defaultIndex={3}
        brand=""
        nav={[]}
        indexLabel="Усі релізи"
        details={false}
        reviews={false}
        frame={false}
        hint=""
        background="transparent"
        color="#FAFAFA"
        serif={display}
        sans={sans}
        display={display}
        fontHref={null}
        ariaLabel="Нові релізи"
      />
    </main>
  );
}
