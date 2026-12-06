import Image from "next/image";
import { footer } from "@/data/site";
import { SocialIcon, socialLabel } from "./social-icon";
import { externalProps, iconLink, textLink } from "./styles";

// Intrinsic size of the Visa file in public/site, so the image reserves its box before loading.
// The filter pulls it into the palette as a flat light silhouette.
const VISA_SIZE = { width: 1920, height: 620 };

// Mastercard is drawn with two overlapping circles instead of its file: no CSS filter makes
// both circles of the red and orange original light and still shows the overlap. It is a brand
// mark, not UI, so the circles are the one place the radius rule makes an exception.
function MastercardMark() {
  return (
    <span role="img" aria-label="Mastercard" className="relative block h-[22px] w-9">
      <span className="absolute top-0 left-0 size-[22px] rounded-full bg-muted opacity-70" />
      <span className="absolute top-0 left-3.5 size-[22px] rounded-full bg-foreground opacity-45" />
    </span>
  );
}

export function Footer() {
  return (
    <footer className="bg-background">
      <div className="container-page pt-16 pb-10 md:pt-24">
        {/* The groups sit on the same two columns as the services, FAQ and newsletter rows
            (5fr and 6fr from lg up); below lg the wrapper vanishes and they share three columns. */}
        <div className="grid gap-12 md:grid-cols-3 md:gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          {[footer.groups.slice(0, 1), footer.groups.slice(1)].map((groups, column) => (
            <div key={column} className="contents lg:grid lg:grid-cols-2 lg:gap-8">
              {groups.map((group, i) => {
                const id = `footer-group-${column === 0 ? i : i + 1}`;
                return (
                  <nav key={group.title} aria-labelledby={id}>
                    <h2 id={id} className="mb-3 font-sans text-sm font-medium text-foreground">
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
                );
              })}
            </div>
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
                {p.name === "Mastercard" ? (
                  <MastercardMark />
                ) : (
                  <Image
                    src={p.src}
                    alt={p.name}
                    width={VISA_SIZE.width}
                    height={VISA_SIZE.height}
                    className="h-[22px] w-auto opacity-70 brightness-0 invert"
                  />
                )}
              </li>
            ))}
          </ul>

          <p className="text-sm text-subtle">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
