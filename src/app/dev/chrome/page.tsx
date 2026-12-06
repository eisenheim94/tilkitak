import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { AddToCart } from "./add-to-cart";

// The cart provider and the toaster come from the root layout.
export default function ChromePreviewPage() {
  return (
    <>
      <Header />
      <main className="container-page min-h-[150vh] py-10">
        <AddToCart />
      </main>
      <Footer />
    </>
  );
}
