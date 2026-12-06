import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";
import { services } from "@/data/site";

// The photograph is centred on the record, so the square crop keeps it.
// The section has no right padding: the image column runs to the viewport edge.
export function Services() {
  const paragraphs = services.body.split(/\n+/).filter(Boolean);

  return (
    <section
      id="services"
      className="py-24 lg:py-32 lg:pl-[max(2.5rem,calc((100%-1280px)/2+2.5rem))]"
    >
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div className="px-6 md:px-10 lg:px-0">
          <h2 className="font-display text-4xl leading-[1.02] tracking-[-0.03em] text-balance md:text-5xl">
            {services.heading}
          </h2>
          <div className="mt-8 flex max-w-[65ch] flex-col gap-5 text-base leading-relaxed text-muted">
            {paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
          <a
            href={services.cta.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonVariants({ size: "lg" })} mt-10`}
          >
            {services.cta.label}
          </a>
        </div>
        <div className="relative aspect-[16/10] w-full md:aspect-[2/1] lg:aspect-square">
          <Image
            src={services.image}
            alt="Платівка на верстаті"
            fill
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
}
