import { CartProvider } from "@/components/playback/cart-provider";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { AddToCart } from "./add-to-cart";

export default function ChromePreviewPage() {
  return (
    <CartProvider>
      <Header />
      <main className="min-h-[150vh] px-5 py-10 md:px-8">
        <AddToCart />
      </main>
      <Footer />
    </CartProvider>
  );
}
