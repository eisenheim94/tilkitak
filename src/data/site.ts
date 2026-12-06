// Hand-written from src/data/raw/site.json (output of scripts/fetch-data.mjs).
// Texts are the live site's own; links point at the live site.

export const LIVE = "https://tt-records.com.ua";

export const logo: { src: string; width: number; height: number } = {
  src: "/site/logo.png",
  width: 381,
  height: 48,
};

export const nav: { label: string; href: string }[] = [
  { label: "Ми видаємо", href: `${LIVE}/catalog` },
  { label: "Хочеш видатись", href: `${LIVE}/want-to-go-out` },
  { label: "Наші проєкти", href: `${LIVE}/our-projects` },
  { label: "Контакти", href: `${LIVE}/contacts` },
];

// The live site opens the cabinet and the cart as modals; these are the pages behind them.
export const account: { favorites: string; cabinet: string; cart: string } = {
  favorites: `${LIVE}/favorites`,
  cabinet: `${LIVE}/auth/login`,
  cart: `${LIVE}/checkout`,
};

// Targets of «Дивитися всі» (new releases and catalog) and «Дізнатись більше» (FAQ).
export const links = {
  catalog: `${LIVE}/catalog`,
  newReleases: `${LIVE}/new`,
  faq: `${LIVE}/cacti-pitannia`,
};

export const formats: { label: string; href: string; image: string; width: number; height: number }[] = [
  { label: "Вініл", href: `${LIVE}/vinil`, image: "/site/format-vinyl.jpg", width: 640, height: 620 },
  { label: "CD диски", href: `${LIVE}/cd-disk`, image: "/site/format-cd.jpg", width: 640, height: 620 },
  { label: "Аудіокасети", href: `${LIVE}/cassette-tape`, image: "/site/format-cassettes.jpg", width: 640, height: 620 },
  { label: "Мерч", href: `${LIVE}/merc`, image: "/site/format-merch.jpg", width: 640, height: 620 },
];

export const services: {
  heading: string;
  body: string;
  image: string;
  width: number;
  height: number;
  cta: { label: string; href: string };
} = {
  heading: "Створимо нову музичну історію разом.",
  // Paragraphs are separated by a blank line. The text is the live site's, typo included.
  body: "Ми допомагаємо артистам втілювати свою музику на фізичних носіях — вінілових платівках, касетах та СD — від мастерингу до релізу. Мрієте доторкнутись до свої творчотсі наживо, ми проведемо вас через увесь процес і подбаємо про кожен етап.\n\nГотові зробити свій реліз частиною музичної культури? Пишіть нам — почнемо створювати його разом.",
  image: "/site/services.jpg",
  width: 1440,
  height: 800,
  cta: { label: "Зв'язатися з нами", href: `${LIVE}/contacts` },
};

export const about: { statement: string; body: string; href: string } = {
  statement: "ТІЛЬКИТАК Records — незалежний український лейбл, заснований у 2023 році.",
  // The mission text of the /about page.
  body: "Відновлення втраченої музичної спадщини та збереження сучасної української сцени на фізичних носіях, створення нової музичної культури. Наш шлях був самобутній та різнобарвний і ми прагнемо передати автентичні звуки нашого народу майбутнім поколінням, адже «Тільки так, бо по-іншому просто ніяк!»",
  href: `${LIVE}/about`,
};

// Answers keep the live site's line breaks: lines starting with "* " are list items.
export const faq: { q: string; a: string }[] = [
  {
    q: "Чому варто купувати вінілові платівки, а не слухати музику онлайн?",
    a: "Вінілові платівки — це не просто носій музики, а цілий ритуал і унікальний досвід прослуховування. Їх обирають за теплий, \"живий\" аналоговий звук, який зберігає повний спектр звучання без цифрових втрат. Процес прослуховування — від вибору платівки до моменту, коли голка торкається диска, — створює особливу атмосферу, що переносить у часи справжньої музичної магії.",
  },
  {
    q: "Як доглядати за вініловими платівками, щоб вони служили довго?",
    a: "Щоб ваші вінілові платівки служили довго, дотримуйтесь простих правил:\n* зберігайте диски вертикально у чистих конвертах, подалі від прямих сонячних променів та вологи;\n* перед прослуховуванням обережно очищайте платівку від пилу антистатичною щіткою;\n* використовуйте чисту голку та програвач із налаштуванням тиску тонарму;\n* уникайте різких перепадів температур та контакту з рідинами.\nПравильний догляд гарантує чисте звучання та довговічність вашої колекції.",
  },
  {
    q: "Чи можна прослухати платівку перед покупкою?",
    a: "Так, зазвичай можна — якщо альбом уже опублікований на стримінгу (наприклад, на Spotify чи інших сервісах), ви маєте змогу прослухати його до покупки на нашому сайті.\nОднак бувають випадки, коли мова йде про архівні релізи, доступні лише на фізичних носіях — вініл, CD або касети. Такі видання не представлені в онлайн-стримінгу, тому їх справжнє звучання можна оцінити лише після придбання та програвання на відповідному обладнанні.",
  },
  {
    q: "У вас є сучасні виконавці чи тільки класика?",
    a: "Ми не обмежуємо себе жанрами — і не обмежуємо інших. У нас знайдеться від електроніки, року та інді — до попу, металу та експериментальної сцени.\nМи вже встигли попрацювати з: Cheev, Мертвий Півень, Ірина Білик, Sasha Norova, Тіна Кароль, hackedface, The Вйо, Yuvi, Andrii Barmalii, Karna, ТОЛ, Степан Гіга, Lama, Гоня — і з тими, кого ще тільки відкриєте для себе.",
  },
  {
    q: "Який програвач підійде для новачка, який тільки починає знайомство з вінілами?",
    a: "Якщо ви тільки починаєте знайомство з вінілом, вибір програвача дуже важливий, адже від нього залежить якість звучання та довговічність платівок. Ось основні параметри, на які варто звернути увагу:\n1. Тип приводу:\n* Ремінний – тихий, менше шумів та вібрацій, популярний у домашніх системах.\n* Прямий – швидкий старт, стабільна швидкість обертання, більше підходить для діджеїв, але може бути дорожчим.\n2. Тонарм і голка:\n* Важливо, щоб тонарм мав регульоване навантаження та антискейтинг, адже це дозволяє голці правильно лягати у канавку платівки, зменшує зношення і забезпечує чистий звук.\n* Використовуйте якісний стилус та стежте за його чистотою — забруднена голка може псувати платівки та погіршувати звук.\n3. Система виходу звуку:\n* Деякі програвачі мають вбудований фонокоректор, який дозволяє підключати їх до звичайних колонок.\n* Якщо у вас є окрема Hi-Fi система, переконайтесь, що програвач має фоно-вихід або можливість підключення через зовнішній фонокоректор.\n4. Стабільність та якість збірки:\n* Програвач повинен бути стійким, без люфтів та зайвих вібрацій.\n* Краще вибирати перевірені моделі від надійних брендів для новачків (Audio-Technica, Pro-Ject, Rega, Fluance).\n5. Додаткові функції для зручності:\n* Автоматичне старт/стоп може бути корисним для тих, хто тільки знайомиться з вінілом.\n* Вбудований USB-вихід для оцифровки платівок — приємний бонус для домашніх колекціонерів.\nДотримуючись цих рекомендацій, ви отримаєте чисте звучання, мінімізуєте ризик пошкодження платівок і зможете насолоджуватися музикою без зайвих турбот.",
  },
];

export const newsletter: { heading: string; label: string; button: string } = {
  heading: "Дізнавайтесь про новинки першими",
  label: "Електронна пошта",
  button: "Підписатись",
};

export const footer: {
  groups: { title: string; links: { label: string; href: string }[] }[];
  socials: { name: "facebook" | "instagram" | "youtube" | "tiktok"; href: string }[];
  payments: { name: string; src: string }[];
  copyright: string;
} = {
  // The live footer has no group titles; these are the spec's names for the three groups.
  groups: [
    {
      title: "Формати",
      links: [
        { label: "Вініл", href: `${LIVE}/vinil` },
        { label: "CD диски", href: `${LIVE}/cd-disk` },
        { label: "Аудіокасети", href: `${LIVE}/cassette-tape` },
        { label: "Мерч", href: `${LIVE}/merc` },
      ],
    },
    {
      title: "Основне",
      links: [
        { label: "Ми видаємо", href: `${LIVE}/catalog` },
        { label: "Хочеш видатись", href: `${LIVE}/want-to-go-out` },
        { label: "Наші проєкти", href: `${LIVE}/our-projects` },
        { label: "Часті питання", href: `${LIVE}/cacti-pitannia` },
        { label: "Контакти", href: `${LIVE}/contacts` },
      ],
    },
    {
      title: "Інформація",
      links: [
        { label: "Наша місія", href: `${LIVE}/about` },
        { label: "Доставка та оплата", href: `${LIVE}/delivery-and-payment` },
        { label: "Гарантія та повернення", href: `${LIVE}/warranty-and-returns` },
        { label: "Умови використання", href: `${LIVE}/terms-of-the-public-offer` },
        { label: "Політика конфіденційності", href: `${LIVE}/politika-konfidenciinosti` },
      ],
    },
  ],
  socials: [
    {
      name: "facebook",
      href: "https://www.facebook.com/p/%D0%A2%D1%96%D0%BB%D1%8C%D0%BA%D0%B8-%D0%A2%D0%B0%D0%BA-Records-61559440531172/",
    },
    { name: "instagram", href: "https://www.instagram.com/tt_records.ua?igsh=MWxibG1oODQxNzdhOA==" },
    { name: "youtube", href: "https://www.youtube.com/@tilkytakrecords" },
    { name: "tiktok", href: "https://www.tiktok.com/@tt.records.ua?_r=1&_t=ZM-91ht1n1l43A" },
  ],
  payments: [
    { name: "Visa", src: "/site/payment-visa.svg" },
    { name: "Mastercard", src: "/site/payment-mastercard.svg" },
  ],
  copyright: "©2026 ТількиТак рекордс. Всі права захищено",
};
