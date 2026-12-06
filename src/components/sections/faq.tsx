"use client";

import { ArrowUpRightIcon } from "@phosphor-icons/react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Reveal } from "@/components/site/reveal";
import { faq, links } from "@/data/site";
import { nbspBeforeDash } from "@/lib/typography";
import { parseAnswer } from "./faq-answer";
import { sectionHeading, textLinkArrowClass, textLinkClass } from "./styles";

export function Faq() {
  return (
    <section id="faq" className="section-y">
      <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <Reveal as="h2" className={`${sectionHeading} self-start lg:sticky lg:top-28`}>
          Часті питання
        </Reveal>
        <Reveal delay={50}>
          <Accordion>
            {faq.map((item, i) => (
              <AccordionItem key={item.q} value={i}>
                <AccordionTrigger className="text-pretty">{nbspBeforeDash(item.q)}</AccordionTrigger>
                <AccordionContent className="max-w-[65ch] pb-8 leading-relaxed text-muted">
                  {parseAnswer(item.a).map((block, j) =>
                    block.kind === "ul" ? (
                      <ul
                        key={j}
                        className="mb-4 list-disc space-y-2 pl-5 marker:text-subtle last:mb-0"
                      >
                        {block.items.map((li) => (
                          <li key={li}>{nbspBeforeDash(li)}</li>
                        ))}
                      </ul>
                    ) : (
                      <p
                        key={j}
                        className={block.strong ? "font-medium text-foreground" : undefined}
                      >
                        {nbspBeforeDash(block.text)}
                      </p>
                    ),
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <a
            href={links.faq}
            target="_blank"
            rel="noopener noreferrer"
            className={`${textLinkClass} mt-10`}
          >
            Дізнатись більше
            <ArrowUpRightIcon aria-hidden="true" className={textLinkArrowClass} />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
