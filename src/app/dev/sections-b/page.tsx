import { About } from "@/components/sections/about";
import { Faq } from "@/components/sections/faq";
import { Newsletter } from "@/components/sections/newsletter";
import { Services } from "@/components/sections/services";

export default function SectionsBPreview() {
  return (
    <main>
      <Services />
      <About />
      <Faq />
      <Newsletter />
    </main>
  );
}
