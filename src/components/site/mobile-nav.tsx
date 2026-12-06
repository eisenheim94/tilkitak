"use client";

import { ListIcon, XIcon } from "@phosphor-icons/react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { account, footer, formats, nav } from "@/data/site";
import { SocialIcon, socialLabel } from "./social-icon";
import { externalProps, iconLink, textLink } from "./styles";

export function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger aria-label="Меню" className={`${iconLink} lg:hidden`}>
        <ListIcon size={24} weight="light" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="gap-0 border-line">
        <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-line pr-2 pl-6">
          <SheetTitle className="font-display text-[13px] leading-none font-normal tracking-[0.14em] text-foreground uppercase">
            Меню
          </SheetTitle>
          <SheetClose className={iconLink} aria-label="Закрити">
            <XIcon size={22} weight="light" aria-hidden="true" />
          </SheetClose>
        </div>

        <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-8">
          <nav aria-label="Основна навігація" className="flex flex-col py-4">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                {...externalProps}
                className={`${textLink} font-display text-base tracking-[0.12em] uppercase`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <nav aria-label="Формати" className="flex flex-col border-t border-line py-4">
            {formats.map((item) => (
              <a key={item.href} href={item.href} {...externalProps} className={`${textLink} text-sm`}>
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex flex-col border-t border-line py-4 sm:hidden">
            <a href={account.favorites} {...externalProps} className={`${textLink} text-sm`}>
              Обране
            </a>
            <a href={account.cabinet} {...externalProps} className={`${textLink} text-sm`}>
              Кабінет
            </a>
          </div>

          <div className="mt-auto border-t border-line pt-4">
            <ul className="-ml-3 flex">
              {footer.socials.map((s) => (
                <li key={s.name}>
                  <a href={s.href} {...externalProps} aria-label={socialLabel[s.name]} className={iconLink}>
                    <SocialIcon name={s.name} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
