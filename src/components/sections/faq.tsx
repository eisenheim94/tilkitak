"use client";

import { ArrowUpRightIcon } from "@phosphor-icons/react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faq, links } from "@/data/site";

type Block =
  | { kind: "p"; text: string; strong: boolean }
  | { kind: "ul"; items: string[] };

// Answers keep the live site's line breaks: "* " starts a list item,
// "1. " starts a numbered lead-in line.
function parseAnswer(answer: string): Block[] {
  const blocks: Block[] = [];
  for (const line of answer.split("\n")) {
    if (line.startsWith("* ")) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(line.slice(2));
      else blocks.push({ kind: "ul", items: [line.slice(2)] });
    } else if (line.trim()) {
      blocks.push({ kind: "p", text: line, strong: /^\d+\.\s/.test(line) });
    }
  }
  return blocks;
}

export function Faq() {
  return (
    <section
      id="faq"
      className="mx-auto w-full max-w-[1280px] px-6 py-24 md:px-10 lg:py-32"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
        <h2 className="self-start font-display text-4xl leading-[1.02] tracking-[-0.03em] md:text-5xl lg:sticky lg:top-28">
          Часті питання
        </h2>
        <div>
          <Accordion>
            {faq.map((item, i) => (
              <AccordionItem key={item.q} value={i}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent className="max-w-[65ch] pb-8 leading-relaxed text-muted">
                  {parseAnswer(item.a).map((block, j) =>
                    block.kind === "ul" ? (
                      <ul
                        key={j}
                        className="mb-4 list-disc space-y-2 pl-5 marker:text-subtle last:mb-0"
                      >
                        {block.items.map((li) => (
                          <li key={li}>{li}</li>
                        ))}
                      </ul>
                    ) : (
                      <p
                        key={j}
                        className={block.strong ? "font-medium text-foreground" : undefined}
                      >
                        {block.text}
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
            className="group/link mt-10 inline-flex items-center gap-1.5 py-2 text-base font-medium underline underline-offset-4"
          >
            Дізнатись більше
            <ArrowUpRightIcon
              aria-hidden="true"
              className="size-4 transition-[translate] duration-200 ease-[var(--ease-out)] group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
