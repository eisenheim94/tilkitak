import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { about } from "@/data/site";

export function About() {
  return (
    <section
      id="about"
      className="mx-auto w-full max-w-[1280px] px-6 py-24 md:px-10 lg:py-32"
    >
      <p className="max-w-[22ch] font-display text-balance text-3xl leading-[1.08] tracking-[-0.03em] md:text-4xl">
        {about.statement}
      </p>
      <p className="mt-12 max-w-[65ch] text-base leading-relaxed text-muted">
        {about.body}
      </p>
      <a
        href={about.href}
        target="_blank"
        rel="noopener noreferrer"
        className="group/link mt-8 inline-flex items-center gap-1.5 py-2 text-base font-medium underline underline-offset-4"
      >
        Детальніше
        <ArrowUpRightIcon
          aria-hidden="true"
          className="size-4 transition-[translate] duration-200 ease-[var(--ease-out)] group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        />
      </a>
    </section>
  );
}
