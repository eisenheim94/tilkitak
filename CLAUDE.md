# ТількиТак Records: прототип головної

Прототип редизайну головної сторінки https://tt-records.com.ua/. Одна сторінка, без бекенду. Герой: каскад вінілових платівок, який перетворюється на програвач, синхронізований з видимим ембедом Spotify.

## Документи

- Спека (джерело правди про те, що будуємо): `docs/superpowers/specs/2026-12-06-tt-records-redesign-design.md`
- План реалізації: `docs/superpowers/plans/2026-12-06-tt-records-redesign.md`
- Вихідні компоненти, з яких зроблено карусель і програвач: `docs/reference/cd-prompt.txt`, `docs/reference/vinyl-prompt.txt`

## Команди

Менеджер пакетів pnpm, Node 22.

- `pnpm dev`: dev-сервер на `http://localhost:3210` (порт зафіксований у скрипті).
- `pnpm build`: продакшн-збірка.
- `pnpm lint`: ESLint.
- `pnpm typecheck`: `tsc --noEmit`.
- `pnpm test`: Vitest (`vitest run`), тести лежать поруч із кодом у `src/**/*.test.ts`.
- `pnpm shots <шлях> [--name <назва>] [--widths 390,768,1440] [--click <css-селектор>]... [--wait <мс>] [--viewport-only]`: скріншоти через Playwright. Потрібен запущений `pnpm dev`. Наприклад, `pnpm shots /dev/tokens --name tokens`. Якщо Playwright просить браузер, якого немає, `pnpm exec playwright install chromium`.
- shadcn: `pnpm dlx shadcn@4.24.1 add <компонент>`. Бібліотека іконок у `components.json` вже `phosphor`.

## Правила

- Мова інтерфейсу українська. Тексти тільки з `src/data/site.ts`, `src/data/products.ts` або зі спеки. Нічого не вигадувати: ні цін, ні тиражів, ні назв треків.
- У нових рядках немає тире (em чи en). Тексти, взяті з чинного сайту дослівно, зберігають свою пунктуацію.
- Одна темна тема. Кольори тільки з токенів у `src/app/globals.css`. Радіус 0 всюди, крім 3D-програвача та iframe Spotify.
- Спектральний градієнт тільки на бейджах релізів, лінії прогресу та фокус-кільці. `#FF4733` тільки на програвачі й на помилках форми.
- Рух і зміни розмітки анімуються лише через `transform` і `opacity`. Зміна кольору при наведенні чи зміні стану (`color`, `background-color`, `border-color`) може мати перехід до 200 мс. Без `transition: all`, без `ease-in`, без слухачів події scroll. `prefers-reduced-motion` прибирає рух, а затухання лишає: у `globals.css` переходи властивості `transform` стають миттєвими, а `opacity` і кольори зберігають тривалість. Keyframe-анімації, що щось рухають, треба самим вимкнути через `motion-reduce:animate-none` або `@media (prefers-reduced-motion: no-preference)`.
- У Tailwind 4 класи `translate-*`, `scale-*` і `rotate-*` задають окремі властивості `translate`, `scale`, `rotate`, а не `transform`. Тому перехід має називати саме їх (`transition-[translate,scale,opacity]`) або використовувати `transition-transform`, але ніколи не `transition-[transform]` окремо.
- Усі класи `hover:` і `group-hover:` працюють лише при `(hover: hover) and (pointer: fine)` (кастомний варіант у `globals.css`).
- Стандартна палітра Tailwind вимкнена (`--color-*: initial`): компілюються тільки токени з `globals.css`, тож `bg-white` чи `bg-black` не існують.
- Токени `accent` (`#FF4733`) і `muted` (`#BCBCBC`) не мають значення shadcn (там це фони). Після кожного `shadcn add` перевірити новий компонент на класи `bg-accent`, `bg-muted`, `text-muted-foreground`.
- Іконки тільки з `@phosphor-icons/react`.
- Кожен елемент керування щось робить. Мертвих кнопок немає.
- z-index тільки з `src/lib/z.ts`. У CSS це змінні `--z-*` у `globals.css` (`z-(--z-overlay)`), тест `src/lib/z.test.ts` стежить, щоб вони збігалися з `Z`.
- Перед тим як писати код для Next, читати відповідну сторінку в `node_modules/next/dist/docs/`.
- У комітах, коментарях і файлах немає жодних згадок про ШІ чи асистентів.

## Звук

- Один контролер Spotify iFrame API на сторінку. Контейнер ембеда не можна ховати через `display: none` чи `visibility: hidden`: ембед тоді не стає готовим. Ховати прозорістю та `inert`.
- `play()` має викликатися синхронно в обробнику кліку користувача.
- Уся логіка відтворення в чистому редʼюсері `src/lib/playback/reducer.ts` з тестами. Компоненти програвача і каруселі лише показують стан.
- Перевірені факти про поведінку ембеда описані в розділі 7 спеки.

## Перевірка

- Скріншоти: `pnpm shots <шлях>` пише PNG у `.shots/` для ширин 390, 768 і 1440 та повідомляє про горизонтальний скрол.
- Сторінки попереднього перегляду окремих частин: `/dev/<назва>`.
