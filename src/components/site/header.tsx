import Image from "next/image";
import Link from "next/link";
import { HeartIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { account, logo, nav } from "@/data/site";
import { CartLink } from "./cart-link";
import { MobileNav } from "./mobile-nav";
import { externalProps, iconLink } from "./styles";

const navLink =
  "inline-flex min-h-11 items-center font-display text-[13px] leading-none tracking-[0.08em] whitespace-nowrap xl:tracking-[0.14em] text-muted uppercase transition-colors duration-150 ease-(--ease-out) hover:text-foreground";

export function Header() {
  return (
    <header
      className="sticky top-0 z-(--z-header) h-[68px] border-b border-line bg-background/85 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
    >
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-5 md:px-8 lg:px-6 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:px-8">
        <Link href="/" aria-label="ТількиТак Records" className="flex h-11 shrink-0 items-center justify-self-start">
          <Image
            src={logo.src}
            width={logo.width}
            height={logo.height}
            alt="ТількиТак Records"
            preload
            className="h-6 w-auto xl:h-[26px]"
          />
        </Link>

        <nav aria-label="Основна навігація" className="hidden items-center justify-center gap-7 lg:flex lg:flex-1 xl:flex-none xl:gap-12">
          {nav.map((item) => (
            <a key={item.href} href={item.href} {...externalProps} className={navLink}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="-mr-3 flex items-center justify-self-end">
          <a href={account.favorites} {...externalProps} aria-label="Обране" className={`${iconLink} max-sm:hidden`}>
            <HeartIcon size={22} weight="light" aria-hidden="true" />
          </a>
          <a href={account.cabinet} {...externalProps} aria-label="Кабінет" className={`${iconLink} max-sm:hidden`}>
            <UserIcon size={22} weight="light" aria-hidden="true" />
          </a>
          <CartLink />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
