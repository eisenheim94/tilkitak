import { HeroStage } from "@/components/hero/hero-stage";
import { About } from "@/components/sections/about";
import { Faq } from "@/components/sections/faq";
import { Formats } from "@/components/sections/formats";
import { NewArrivals } from "@/components/sections/new-arrivals";
import { Newsletter } from "@/components/sections/newsletter";
import { Services } from "@/components/sections/services";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { NowPlayingBar } from "@/components/site/now-playing-bar";

export default function Home() {
  return (
    <>
      {/* Here and not in the layout: the /dev preview routes have no main#main to jump to. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-(--z-toast) focus:bg-foreground focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-background"
      >
        Перейти до вмісту
      </a>
      <Header />
      {/* The skip link focuses main, which would otherwise get the ring around the whole page. */}
      <main id="main" tabIndex={-1} className="focus-visible:shadow-none focus-visible:outline-0">
        <HeroStage />
        <Formats />
        <NewArrivals />
        <Services />
        <About />
        <Faq />
        <Newsletter />
      </main>
      <Footer />
      <NowPlayingBar />
    </>
  );
}
