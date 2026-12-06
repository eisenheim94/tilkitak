import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PANGRAM =
  "Жебракують філософи при ґанку церкви в Гадячі, ще й шатро їхнє п'яне знаємо";
const DIGITS = "0123456789";

const SWATCHES = [
  { name: "background", hex: "#101010", cls: "bg-background" },
  { name: "surface", hex: "#1B1B1B", cls: "bg-surface" },
  { name: "surface-2", hex: "#202020", cls: "bg-surface-2" },
  { name: "line", hex: "#3E3E3E", cls: "bg-line" },
  { name: "foreground", hex: "#FAFAFA", cls: "bg-foreground" },
  { name: "muted", hex: "#BCBCBC", cls: "bg-muted" },
  { name: "subtle", hex: "#808080", cls: "bg-subtle" },
  { name: "accent", hex: "#FF4733", cls: "bg-accent" },
];

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-line py-8">
      <h2 className="mb-6 font-mono text-sm text-subtle">{title}</h2>
      {children}
    </section>
  );
}

export default function TokensPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="mb-10 font-display text-4xl font-bold md:text-5xl">
        Токени
      </h1>

      <Block title="font-display, 400 і 700">
        <p className="mb-4 font-display text-2xl font-normal md:text-3xl">
          {PANGRAM}
        </p>
        <p className="mb-4 font-display text-2xl font-bold md:text-3xl">
          {PANGRAM}
        </p>
        <p className="font-display text-3xl">{DIGITS}</p>
      </Block>

      <Block title="font-sans">
        <p className="mb-4 font-sans text-xl">{PANGRAM}</p>
        <p className="font-sans text-xl">{DIGITS}</p>
      </Block>

      <Block title="font-mono">
        <p className="mb-4 font-mono text-lg">{PANGRAM}</p>
        <p className="font-mono text-lg">{DIGITS}</p>
      </Block>

      <Block title="Кольори">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {SWATCHES.map((s) => (
            <li key={s.name} className="border border-line bg-surface">
              <div className={`${s.cls} h-20 border-b border-line`} />
              <div className="p-3">
                <p className="font-mono text-sm">{s.name}</p>
                <p className="font-mono text-xs text-muted">{s.hex}</p>
              </div>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="bg-spectrum">
        <div className="bg-spectrum h-6 w-full" />
      </Block>

      <Block title="Кнопки">
        <div className="flex flex-wrap gap-4">
          <Button size="lg">Зв&apos;язатися з нами</Button>
          <Button size="lg" variant="secondary">
            Детальніше
          </Button>
        </div>
      </Block>

      <Block title="Поле вводу">
        <div className="grid max-w-sm gap-2">
          <Label htmlFor="tokens-email">Електронна пошта</Label>
          <Input id="tokens-email" type="email" placeholder="name@example.com" />
        </div>
      </Block>
    </main>
  );
}
