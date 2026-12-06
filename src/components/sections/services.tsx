import Image from "next/image";
import { Reveal } from "@/components/site/reveal";
import { buttonVariants } from "@/components/ui/button";
import { services } from "@/data/site";
import { nbspBeforeDash } from "@/lib/typography";
import { sectionHeading } from "./styles";

// The photograph is centred on the record, so the square crop keeps it.
// From lg up the section has no right padding: the image column runs to the viewport
// edge, while the text column starts on the page container's left edge (--page-gutter).
export function Services() {
  const paragraphs = services.body.split(/\n+/).filter(Boolean);

  return (
    <section id="services" className="section-y lg:pl-(--page-gutter)">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div className="container-page lg:p-0">
          <Reveal as="h2" className={sectionHeading}>
            {nbspBeforeDash(services.heading)}
          </Reveal>
          <Reveal
            delay={50}
            className="mt-8 flex max-w-[65ch] flex-col gap-5 text-base leading-relaxed text-muted"
          >
            {paragraphs.map((text) => (
              <p key={text}>{nbspBeforeDash(text)}</p>
            ))}
          </Reveal>
          <Reveal delay={100} className="mt-10">
            <a
              href={services.cta.href}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "lg" })}
            >
              {services.cta.label}
            </a>
          </Reveal>
        </div>
        <Reveal delay={150} className="relative aspect-[16/10] w-full md:aspect-[2/1] lg:aspect-square">
          <Image
            src={services.image}
            alt="Платівка на верстаті"
            fill
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="object-cover object-center"
          />
        </Reveal>
      </div>
    </section>
  );
}
