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
      <Header />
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
