import { FacebookLogoIcon, InstagramLogoIcon, TiktokLogoIcon, YoutubeLogoIcon } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { footer } from "@/data/site";

type SocialName = (typeof footer.socials)[number]["name"];

export const socialLabel: Record<SocialName, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
};

const icons: Record<SocialName, Icon> = {
  facebook: FacebookLogoIcon,
  instagram: InstagramLogoIcon,
  youtube: YoutubeLogoIcon,
  tiktok: TiktokLogoIcon,
};

export function SocialIcon({ name }: { name: SocialName }) {
  const Glyph = icons[name];
  return <Glyph size={22} weight="light" aria-hidden="true" />;
}
