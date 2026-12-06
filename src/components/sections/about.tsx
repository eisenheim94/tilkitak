import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Reveal } from "@/components/site/reveal";
import { about } from "@/data/site";
import { nbspBeforeDash } from "@/lib/typography";
import { textLinkArrowClass, textLinkClass } from "./styles";

export function About() {
  return (
    <section id="about" className="section-y">
      <div className="container-page">
        <Reveal
          as="p"
          className="max-w-[22ch] font-display text-3xl leading-[1.08] tracking-[-0.03em] text-balance md:text-4xl"
        >
          {nbspBeforeDash(about.statement)}
        </Reveal>
        <Reveal as="p" delay={50} className="mt-12 max-w-[65ch] text-base leading-relaxed text-muted">
          {nbspBeforeDash(about.body)}
        </Reveal>
        <Reveal delay={100} className="mt-8">
          <a href={about.href} target="_blank" rel="noopener noreferrer" className={textLinkClass}>
            Детальніше
            <ArrowUpRightIcon aria-hidden="true" className={textLinkArrowClass} />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
