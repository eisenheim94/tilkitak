# ТількиТак Records: прототип головної

Прототип редизайну головної сторінки https://tt-records.com.ua/. Одна сторінка, без бекенду. Герой: каскад вінілових платівок, який перетворюється на програвач, синхронізований з видимим ембедом Spotify.

## Документи

- Спека (джерело правди про те, що будуємо): `docs/superpowers/specs/2026-12-06-tt-records-redesign-design.md`
- План реалізації: `docs/superpowers/plans/2026-12-06-tt-records-redesign.md`
- Вихідні компоненти, з яких зроблено карусель і програвач: `docs/reference/cd-prompt.txt`, `docs/reference/vinyl-prompt.txt`

## Команди

Менеджер пакетів pnpm, Node 22.

- `pnpm dev`: dev-сервер на `http://localhost:3210` (порт зафіксований у скрипті).
- `pnpm build`: продакшн-збірка (працює поруч із запущеним `pnpm dev`).
- `pnpm lint`: ESLint.
- `pnpm typecheck`: `tsc --noEmit`.
- `pnpm test`: Vitest (`vitest run`), тести лежать поруч із кодом у `src/**/*.test.ts`.
- `pnpm check:sound`: перевірка звуку (`scripts/check-sound.mjs`). Безголовий Chromium з `--autoplay-policy=document-user-activation-required` відкриває `/`, чекає секунду, клікає «Поставити платівку», чекає `#stage[data-status="playing"]` (до 10 с), двічі читає час на LCD з паузою 3 с і вимагає, щоб він ріс, потім тисне клавішу «Пауза» і чекає `data-status="paused"` (до 2 с). Друкує `sound ok` або причину збою з кодом 1. Читає `#stage[data-status]`, `#stage[data-mode]` і текст LCD. Зелений прогін доводить, що реліз із джерелом Spotify справді грає через ембед: `data-mode` має бути `album` або `artist`, а режим `silent` (запасний, коли скрипт Spotify не завантажився) скрипт відхиляє, бо в ньому статус теж `playing` і LCD рахує локальним таймером без звуку. Потрібен запущений `pnpm dev`.
- `pnpm shots <шлях> [--name <назва>] [--widths 390,768,1440] [--click <css-селектор>]... [--wait <мс>] [--viewport-only]`: скріншоти через Playwright. Потрібен запущений `pnpm dev`. Наприклад, `pnpm shots /dev/tokens --name tokens`. Для головної: `pnpm shots / --name home --widths 390,768,1024,1440` і з відкритим програвачем `pnpm shots / --name home-player --widths 390,768,1024,1440 --click 'text=Поставити платівку' --wait 5000`. Клік зразу після завантаження може випередити скрипт Spotify: тоді платівка стартує сама за мить. Повна сторінка містить fixed-смужку «Зараз грає» (схована під нижнім краєм першого екрана), на знімку вона виглядає як смуга на висоті 900 px: це не дефект сторінки. Якщо Playwright просить браузер, якого немає, `pnpm exec playwright install chromium`.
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
- Одна ширина сторінки: утиліта `container-page` у `globals.css` (`max-w-[1440px]`, поля 20, 32 і 48 px на 390, 640 і 1024). Її беруть шапка, підвал, смужка «Зараз грає» і вміст кожної секції. Повноекранні елементи (сцена, ряд новинок, зображення послуг, фон розсилки) лишаються на всю ширину, але їхній вміст починається з тієї самої лівої лінії: для цього є змінна `--page-gutter` (`pl-(--page-gutter)`). Якщо додаєте секцію, лівий край заголовка має збігатися з логотипом.
- Один вертикальний ритм: кожна секція має `section-y` (по 40 px зверху й знизу на телефоні, по 64 px від md), тож сусідні секції стоять на 80 і 128 px одна від одної. Секція з власним фоном (розсилка) додає зовнішній відступ `mt-10 md:mt-16` замість внутрішнього.
- Заголовки секцій беруть клас `sectionHeading` з `src/components/sections/styles.ts`. Вміст секцій поза героєм обгортається в `Reveal` зі зсувом 50 мс між сусідами.
- Пробіл перед тире в текстах сайту при показі стає нерозривним (`nbspBeforeDash` у `src/lib/typography.ts`): тире не починає рядок. Дані в `src/data` не змінюються.
- Кожен елемент керування щось робить. Мертвих кнопок немає.
- z-index тільки з `src/lib/z.ts`. У CSS це змінні `--z-*` у `globals.css` (`z-(--z-overlay)`), тест `src/lib/z.test.ts` стежить, щоб вони збігалися з `Z`.
- Перед тим як писати код для Next, читати відповідну сторінку в `node_modules/next/dist/docs/`.
- У комітах, коментарях і файлах немає жодних згадок про ШІ чи асистентів.

## Звук

- Один контролер Spotify iFrame API на сторінку. Контейнер ембеда не можна ховати через `display: none` чи `visibility: hidden`: ембед тоді не стає готовим. Ховати прозорістю та `inert`.
- `play()` має викликатися синхронно в обробнику кліку користувача.
- Уся логіка відтворення в чистому редʼюсері `src/lib/playback/reducer.ts` з тестами. Компоненти програвача і каруселі лише показують стан.
- Перевірені факти про поведінку ембеда описані в розділі 7 спеки.
- Перевірено в безголовому Chromium (Задача 3): `restart()` перезапускає альбом з першої пісні, а не поточну. Тому `SPOTIFY_PREV_SUPPORTED = false` у `src/lib/playback/spotify-api.ts`, і клавіші «попередній» у режимах Spotify немає (у тихому режимі вона є). Щоб повернути її, потрібно змінити константу, але тоді вона означатиме «альбом з початку».

## Структура файлів

- `src/app/layout.tsx`: шрифти, `PlaybackProvider`, `CartProvider`, `Toaster`, посилання «Перейти до вмісту».
- `src/app/page.tsx`: головна, серверний компонент: `Header`, `main#main` (`HeroStage`, `Formats`, `NewArrivals`, `Services`, `About`, `Faq`, `Newsletter`), `Footer`, `NowPlayingBar`.
- `src/app/globals.css`: токени, `container-page`, `section-y`, `--page-gutter`, фокус-кільце, правила для зменшеного руху.
- `src/components/site/`: шапка, мобільне меню, лічильник кошика, підвал, смужка «Зараз грає» (`now-playing-bar.tsx`, у кінці документа додає відступ висотою зі смужку, поки вона видна), `reveal.tsx`.
- `src/components/hero/`: сцена «Нові релізи» (полиця, програвач, переліт платівки).
- `src/components/sections/`: шість секцій під героєм, картка товару, `styles.ts` зі спільними класами.
- `src/components/playback/`: провайдери відтворення і кошика, слот ембеда Spotify. `src/lib/playback/`: чистий редʼюсер, обгортка API Spotify.
- `src/components/ui/`: shadcn (Base UI) і два великі компоненти: `disc-cascade-carousel.tsx`, `portable-cd-player.tsx`.
- `src/components/vinyl/`: платівка (`VinylFace`).
- `src/data/`: `site.ts`, `products.ts`, `types.ts`, `raw/` (знімок з чинного сайту, збирає `scripts/fetch-data.mjs`).
- `scripts/`: `shots.mjs`, `check-sound.mjs`, `fetch-data.mjs`.

## Що імітується

- Кошик: лічильник у шапці і сповіщення «Додано в кошик», справжнього кошика немає (`cart-provider.tsx`). Посилання «Кошик» веде на чинний сайт.
- Розсилка: перевірка адреси і успіх через 900 мс, нічого не зберігається і не надсилається (`newsletter.tsx`).
- Обране: серце на картці зафарбовується лише в стані компонента, після перезавантаження зникає. Посилання «Обране» в шапці веде на чинний сайт.
- Усі посилання на товари, категорії, кабінет і сторінки інформації ведуть на https://tt-records.com.ua і відкриваються в новій вкладці.

## Перевірка

- Скріншоти: `pnpm shots <шлях>` пише PNG у `.shots/` для ширин 390, 768 і 1440 (або тих, що задано в `--widths`) та повідомляє про горизонтальний скрол.
- Звук: `pnpm check:sound`.
- Сторінки попереднього перегляду окремих частин: `/dev/<назва>`: `tokens`, `data`, `playback`, `player`, `cascade`, `stage`, `chrome` (шапка і підвал), `sections-a` (формати і новинки), `sections-b` (послуги, про нас, питання, розсилка). Провайдери і `Toaster` беруться з кореневого layout, тож на цих сторінках їх не монтують.
- Перед здачею: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:sound`, `pnpm build`.
