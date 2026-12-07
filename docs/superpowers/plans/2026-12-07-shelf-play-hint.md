# Полиця: іконка на кнопці, обертання і значок play на дотику. План реалізації

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** На дотикових екранах обрана платівка в каскаді крутиться сама і має напівпрозорий значок play у центрі обкладинки; кнопка «Поставити платівку» має іконку play.

**Architecture:** Обертання і значок керує CSS каруселі (`disc-cascade-carousel.tsx`): медіазапит «немає наведення» плюс `[data-active]` і новий прапорець кореня `data-play-hint`. Значок лежить на передній стінці конверта (`.dcc-sf`), тож рухається з ним у 3D без JS. Полиця вмикає значок, поки не обрано платівку.

**Tech Stack:** Next 16, React 19, Tailwind 4, `@phosphor-icons/react`, Playwright (скрипт знімків).

**Spec:** `docs/superpowers/specs/2026-12-07-shelf-play-hint-design.md` (зміна до `docs/superpowers/specs/2026-12-06-tt-records-redesign-design.md`).

**Оновлення 2026-12-07:** значок play на обкладинці (`playHint`, `.dcc-play`) збудували за цим планом і прибрали на прохання замовника. У коді лишилися іконка на кнопці, обертання на дотику і `--touch`. Обертання на дотику не діє на платівку, що в програвачі (`:not([data-pulled])`): вона захована і крутилася б даремно. Кроки про значок нижче збережено як запис.

## Global Constraints

- Медіазапит дотику: `not all and (hover: hover) and (pointer: fine)`, точне доповнення кастомного варіанта `hover` з `globals.css`.
- Обертання: `spin` секунд на оберт (полиця передає 6). Під час свайпу (`data-dragging`) стоїть. `prefers-reduced-motion: reduce` прибирає обертання (правило вже є).
- Значок: квадрат 48 px, радіус 0, фон `color-mix(in oklab, var(--color-background) 55%, transparent)`, іконка `PlayIcon` `weight="fill"` 20 px кольору `var(--color-foreground)`. Без `backdrop-filter`.
- Перехід значка тільки `opacity`, 200 мс, `var(--ease-out)`. Без `ease-in`, без `transition: all`.
- Іконки тільки з `@phosphor-icons/react`. Кольори тільки з токенів. У нових рядках немає тире (em чи en). Жодних згадок про ШІ.
- Коміти тільки на прохання користувача.

## Review Focus

- Свайп на телефоні: значок і обертання переходять на новий обраний конверт, старий гасне; під час перетягування платівка не крутиться.
- Тап по обраному конверту: значок гасне, поки конверт з'їжджає; копія в перельоті не крутиться і стає точно на платівку (кут бере `measure-flight`).
- Повернення «До платівок»: значок повертається, обрана платівка знову крутиться.
- ПК (курсор): ні значка, ні обертання без наведення; під наведенням як раніше.
- `prefers-reduced-motion`: значок є, обертання немає.

Перевіряє все це Task 2, Step 4 (скрипт стилів) і Step 5 (знімки).

---

### Task 1: Прапорець `--touch` у скрипті знімків

**Files:**
- Modify: `scripts/shots.mjs` (`parseArgs`, `browser.newContext`, рядок Usage)
- Modify: `CLAUDE.md` (опис `pnpm shots`)

**Interfaces:**
- Produces: `pnpm shots <шлях> --touch` знімає з контекстом Playwright `{ hasTouch: true, isMobile: true }`.

- [ ] **Step 1:** `opts.touch = false` за замовчуванням, `--touch` вмикає; передати `hasTouch: opts.touch, isMobile: opts.touch` у `newContext`; дописати `[--touch]` у Usage.
- [ ] **Step 2:** Перевірити, що емуляція справді вимикає наведення: одноразовий скрипт у scratchpad з тим самим контекстом виконує `matchMedia("(hover: hover) and (pointer: fine)").matches`. Очікується `false` з `--touch` і `true` без.
- [ ] **Step 3:** У `CLAUDE.md` додати `[--touch]` до синтаксису і одне речення: без `--touch` знімається поведінка ПК навіть на 390 px; на телефоні обрана платівка крутиться і має значок play, тож мобільний знімок робиться з `--touch`.

### Task 2: Обертання і значок на дотику, іконка на кнопці

**Files:**
- Modify: `src/components/ui/disc-cascade-carousel.tsx` (CSS-рядок біля `.dcc-idle`, `Sleeve`, проп і `data-play-hint` на корені, коментар-шапка, опис `spin`)
- Modify: `src/components/hero/shelf-view.tsx` (проп `playHint`, коментар біля `spin`, іконка на кнопці)
- Modify: `docs/superpowers/specs/2026-12-06-tt-records-redesign-design.md:109,124`

**Interfaces:**
- Consumes: `--touch` з Task 1.
- Produces: `DiscCascadeCarouselProps.playHint?: boolean` (за замовчуванням `false`): показати на дотикових екранах значок play у центрі обкладинки обраного конверта. Корінь отримує `data-play-hint` коли `true`.

- [ ] **Step 1: CSS каруселі.** Додати до рядка стилів:
  - `.dcc-play`: абсолютний квадрат 48 px по центру `.dcc-sf` (поверх обкладинки), `display:grid;place-items:center`, фон і колір із Global Constraints, `opacity:0`, `transition:opacity .2s var(--ease-out,cubic-bezier(.23,1,.32,1))`, `pointer-events:none`.
  - `@media not all and (hover:hover) and (pointer:fine){ .dcc-root[data-spin]:not([data-dragging]) .dcc-slide[data-active] .dcc-idle{animation-play-state:running} .dcc-root[data-play-hint] .dcc-slide[data-active] .dcc-play{opacity:1} }`. Правило обертання стоїть після правила паузи для `data-dragging` і само виключає перетягування.
- [ ] **Step 2: Розмітка.** `Sleeve` приймає `hint: boolean` і, коли `true`, рендерить у `.dcc-sf` після обкладинки `<span className="dcc-play" aria-hidden="true"><PlayIcon weight="fill" size={20} /></span>`. Слайди передають `hint={playHint}` (значок є в кожному конверті, видимість керує CSS, тож перемикання обраного дає згасання і появу). Корінь: `data-play-hint={playHint ? "" : undefined}`. Оновити шапку-коментар (`spin` на дотику крутить постійно; `playHint`) і JSDoc `spin`.
- [ ] **Step 3: Полиця.** `playHint={state.view !== "player"}`; коментар біля `spin={6}`: під курсором на ПК, постійно на дотику. Кнопка: `<PlayIcon aria-hidden weight="fill" data-icon="inline-start" />` перед «Поставити платівку».
- [ ] **Step 4: Перевірка стилів.** Одноразовий Playwright-скрипт у scratchpad, 390 px, `/`:
  - з дотиком: в активного слайда `.dcc-idle` має `animationPlayState === "running"`, `.dcc-play` має `opacity === "1"` (після 300 мс); у сусіднього слайда `.dcc-play` має `"0"`; після кліку «Наступна платівка» і 400 мс те саме для нового активного, старий `"0"`; після кліку по обраному слайду і 300 мс `.dcc-play` у ньому `"0"`.
  - без дотику: `.dcc-idle` має `"paused"`, `.dcc-play` має `"0"`.
  - з дотиком і `reducedMotion: "reduce"`: `.dcc-idle` має `animationName === "none"`, `.dcc-play` має `"1"`.
- [ ] **Step 5: Знімки.** `pnpm shots / --name shelf-touch --widths 390,768 --viewport-only --touch` (значок у центрі обкладинки, квадрат, не крутиться); `pnpm shots / --name shelf-desktop --widths 390,1440 --viewport-only` (значка немає, іконка на кнопці); `pnpm shots / --name shelf-touch-player --widths 390 --touch --click 'text=Поставити платівку' --wait 5000` (програвач як раніше).
- [ ] **Step 6: Спека.** Рядок 124: замінити «На телефоні вона просто визирає більше.» описом: на дотикових екранах обрана платівка крутиться постійно (оберт за 6 с, на свайпі стоїть, без руху при зменшеному русі) і має в центрі обкладинки напівпрозорий квадратний значок play 48 px, який гасне, коли платівку обрано. Рядок 109: головна кнопка «Поставити платівку» з іконкою play.
- [ ] **Step 7: Перевірки.** `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:sound`, `pnpm build`: усі з кодом 0, `sound ok`.
