import Image from "next/image";
import { footer } from "@/data/site";
import { SocialIcon, socialLabel } from "./social-icon";
import { externalProps, iconLink, textLink } from "./styles";

// Intrinsic sizes of the files in public/site, so the images reserve their box before loading.
// The filter pulls each mark into the palette: Visa as a flat light silhouette,
// Mastercard in grey tones so its two circles and their overlap stay distinct.
const PAYMENT_SIZE: Record<string, { width: number; height: number; filter: string }> = {
  Visa: { width: 1920, height: 620, filter: "brightness-0 invert" },
  Mastercard: { width: 1000, height: 618, filter: "grayscale brightness-[1.7]" },
};

export function Footer() {
  return (
    <footer className="border-t border-line bg-background">
      <div className="mx-auto max-w-[1600px] px-5 pt-16 pb-10 md:px-8 md:pt-24">
        <div className="grid gap-12 md:grid-cols-3 md:gap-8">
          {footer.groups.map((group, i) => (
            <nav key={group.title} aria-labelledby={`footer-group-${i}`}>
              <h2
                id={`footer-group-${i}`}
                className="mb-3 font-sans text-sm font-medium text-foreground"
              >
                {group.title}
              </h2>
              <ul className="flex flex-col">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} {...externalProps} className={`${textLink} text-sm`}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-8 border-t border-line pt-8 md:mt-24 md:flex-row md:items-center md:justify-between">
          <ul className="-ml-3 flex">
            {footer.socials.map((s) => (
              <li key={s.name}>
                <a href={s.href} {...externalProps} aria-label={socialLabel[s.name]} className={iconLink}>
                  <SocialIcon name={s.name} />
                </a>
              </li>
            ))}
          </ul>

          <ul className="flex items-center gap-6">
            {footer.payments.map((p) => (
              <li key={p.name} className="flex">
                <Image
                  src={p.src}
                  alt={p.name}
                  width={PAYMENT_SIZE[p.name].width}
                  height={PAYMENT_SIZE[p.name].height}
                  className={`h-[22px] w-auto opacity-70 ${PAYMENT_SIZE[p.name].filter}`}
                />
              </li>
            ))}
          </ul>

          <p className="text-sm text-subtle">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
