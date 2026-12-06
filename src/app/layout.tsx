import type { Metadata } from "next";
import { JetBrains_Mono, Onest } from "next/font/google";
import localFont from "next/font/local";
import { CartProvider } from "@/components/playback/cart-provider";
import { PlaybackProvider } from "@/components/playback/playback-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const display = localFont({
  src: [
    {
      path: "../../public/fonts/SportingGrotesque-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/SportingGrotesque-Bold.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
});

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ТількиТак Records",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uk">
      <body
        className={`${display.variable} ${onest.variable} ${jetbrainsMono.variable} min-h-[100dvh] bg-background text-foreground font-sans antialiased`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-(--z-toast) focus:bg-foreground focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-background"
        >
          Перейти до вмісту
        </a>
        <PlaybackProvider>
          <CartProvider>
            {children}
            <Toaster />
          </CartProvider>
        </PlaybackProvider>
      </body>
    </html>
  );
}
