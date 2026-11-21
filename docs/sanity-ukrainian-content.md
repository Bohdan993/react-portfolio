# Sanity: Ukrainian content (DRAFT)

> **Superseded in part.** The **abouts** and **experiences** sections below are superseded by `docs/sanity-content-update.json` (new English and Ukrainian copy); apply it with `node scripts/sanity-update-content.mjs` (see `docs/sanity-content-update.md`). This file is still the source for the **testimonials** Ukrainian translations: import them with `node scripts/sanity-import-uk.mjs --only <id>`, one testimonial id at a time, so the old abouts/experiences drafts are not written.

> **DRAFT machine-assisted translations — review before pasting into Studio.**

Snapshot of the production dataset taken read-only through the public Sanity API. Only text the site actually shows is listed.

## How to use

1. Deploy the updated Studio schema (see "Deploying" below) so the new **(UA)** fields appear.
2. Open the Studio, open each document listed here, and paste the Ukrainian text into the matching field marked **(UA)** (`titleUk`, `descriptionUk`, ...). Review and edit the wording first.
3. Publish the document. Leaving a **(UA)** field empty is fine: the Ukrainian site then shows the English text for that field.
4. For `workExperience` entries inside an `experiences` document, the multi-line description keeps the same format as the English one: one bullet per line, each starting with `- `.

Not translated on purpose: `skills` names (technology names), `works` tags (they are filter keys), client names, image/link fields, and `brands`.

## Deploying the schema

The Studio lives in `backend/` (Sanity Studio v2). Run `npm start` there to try it locally (`sanity start`). To publish the Studio, run `npm run build` in `backend/` and deploy it the way you usually do (for a hosted Studio: `npx sanity deploy`). Schemas are code, so no dataset migration is needed. Existing documents keep their data.

---

## abouts (field `title` → `titleUk`, `description` → `descriptionUk`)

### Full-Stack Node.js (`0338dd66-9748-4de9-9fc0-6c43200aab72`)

| Field | English | Ukrainian draft |
|---|---|---|
| title | Full-Stack Node.js | Full-Stack Node.js |
| description | Designing and building RESTful APIs with Node.js and Express.js, integrating third-party services end-to-end. | Проєктую та створюю RESTful API на Node.js і Express.js, інтегрую сторонні сервіси від початку до кінця. |

### Frontend Developer (`30d7f61d-0723-4bac-b170-98e6ef743c9b`)

| Field | English | Ukrainian draft |
|---|---|---|
| title | Frontend Developer | Frontend-розробник |
| description | 7+ years building high-performance, pixel-perfect React applications across e-commerce, SaaS, fintech, and corporate web for clients across Europe and beyond. | Понад 7 років створюю швидкі, піксель-перфект React-застосунки для e-commerce, SaaS, фінтеху та корпоративних сайтів для клієнтів з Європи та не тільки. |

### CMS & Performance (`a36169db-3d30-4f2b-8e47-05be46e64225`)

| Field | English | Ukrainian draft |
|---|---|---|
| title | CMS & Performance | CMS і продуктивність |
| description | Deep WordPress, OpenCart, and Joomla expertise, with a track record of 90+ Google Lighthouse scores and page loads cut by up to 60%. | Глибоко знаю WordPress, OpenCart і Joomla; маю досвід досягнення 90+ балів Google Lighthouse та скорочення часу завантаження сторінок до 60%. |

### Full Ownership (`c0d72da7-7ab3-4f57-b1d6-ee248de98fe9`)

| Field | English | Ukrainian draft |
|---|---|---|
| title | Full Ownership | Повна відповідальність |
| description | 20+ delivered projects, 100% Job Success Rate, and 50+ five-star client reviews — from initial scoping to post-launch optimization. | Понад 20 завершених проєктів, 100% Job Success Rate і понад 50 п'ятизіркових відгуків клієнтів — від первинного планування до оптимізації після запуску. |

---

## works (field `title` → `titleUk`, `description` → `descriptionUk`; tags are not translated)

### Modert UI/UX Website (`cbf13aa6-1461-4c18-b113-ee6525f3058b`)

| Field | English | Ukrainian draft |
|---|---|---|
| title | Modert UI/UX Website | Сайт із сучасним UI/UX |
| description | Modert UI/UX Website | Сайт із сучасним UI/UX |

Note: the English title and description are identical in the CMS. "Modert" looks like a typo of "Modern"; the draft translates the intended meaning. Fix the English text too if you agree.

---

## experiences (field `year` → `yearUk`; each role inside `works`: `name` → `nameUk`, `company` → `companyUk`, `description` → `descriptionUk`)

The site currently shows the role name, the year and the bullet list. The company is not displayed, but fill it in anyway in case the layout shows it later.

### 2025 – Present (`HeCWbHWD5tDI8jP5AFkqHr`)

| Field | English | Ukrainian draft |
|---|---|---|
| year | 2025 - Present | 2025 - Теперішній час |
| role name | Front End Developer | Frontend-розробник |
| company | Norml Studio | Norml Studio |

Description (`descriptionUk`), paste as is:

```
- Розробляв і налаштовував форми Formstack, оптимізуючи збір даних і зручність для користувачів.
- Створював і підтримував сайти на WordPress із адаптивним дизайном і стабільною роботою.
- Проєктував і реалізовував RESTful API на Express.js для ефективного обміну даними.
- Створював виразні та продуктивні анімації на GSAP, покращуючи взаємодію користувачів із сайтом.
```

English original:

```
- Developed and customized Formstack forms, optimizing data collection and user experience.
- Built and maintained WordPress websites, ensuring responsive design and seamless performance.
- Designed and implemented RESTful APIs using Express.js to facilitate efficient data exchange.
- Created engaging and high-performance animations using GSAP, enhancing user interactions.
```

### 2020 – 2025 (`KLESl4q71mIjDlgmy5oj8t`)

| Field | English | Ukrainian draft |
|---|---|---|
| year | 2020 - 2025 | 2020 - 2025 (leave empty, same text) |
| role name | Freelance Front-End Developer | Frontend-розробник (фриланс) |
| company | Freelance / Remote | Фриланс / віддалено |

Description (`descriptionUk`), paste as is:

```
- Працював над проєктами «під ключ» повного циклу та вдосконалював наявні, забезпечуючи безперебійну розробку й оптимізацію.
- Розробляв і налаштовував сайти на WordPress та OpenCart, дбаючи про функціональність і адаптивність.
- Створював динамічні вебзастосунки на React і Redux, покращуючи масштабованість і підтримуваність.
- Верстав точні піксель-перфект адаптивні макети, інтегрував сторонні API та вів повний процес розробки від початку до кінця.
```

English original:

```
- Worked on full-cycle "turnkey" projects and enhanced existing ones, ensuring seamless development and optimization.
- Developed and customized websites using WordPress and OpenCart, ensuring functionality and responsiveness.
- Built dynamic web applications using React and Redux, improving scalability and maintainability.
- Delivered high-precision, pixel-perfect responsive layouts; integrated third-party APIs; managed the full development process end-to-end.
```

### 2017 – 2020 (`uEiB3idUVUWG4MN1Q1kjut`)

| Field | English | Ukrainian draft |
|---|---|---|
| year | 2017 - 2020 | 2017 - 2020 (leave empty, same text) |
| role name | Front End Developer | Frontend-розробник |
| company | Agency Dimbrovskyi, Zhytomyr, Ukraine | Агенція Dimbrovskyi, Житомир, Україна |

Description (`descriptionUk`), paste as is:

```
- Розробляв лендінги та повноцінні сайти за дизайн-макетами, забезпечуючи піксельну точність і адаптивну верстку.
- Оптимізував продуктивність сайтів для Google PageSpeed, скорочуючи час завантаження та покращуючи загальний досвід користувачів.
- Створював і підтримував сайти на WordPress, Joomla та OpenCart, налаштовуючи теми й плагіни під потреби клієнтів.
- Співпрацював із дизайнерами та бекенд-розробниками; забезпечував кросбраузерну сумісність і підхід mobile-first.
```

English original:

```
- Developed landing pages and full-scale websites from design mockups, ensuring pixel-perfect implementation and responsive layouts.
- Optimized website performance for Google PageSpeed, improving loading times and overall user experience.
- Built and maintained websites using WordPress, Joomla, and OpenCart, customizing themes and plugins for client needs.
- Collaborated with designers and backend developers; ensured cross-browser compatibility and mobile-first design.
```

---

## testimonials (field `company` → `companyUk`, `feedback` → `feedbackUk`; client names stay as is)

### Max Tymoshyn (`7yy3ie3orff1IjzaduIovJ`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | Norml Studio | Norml Studio (leave empty) |
| feedback | Quickly got up to speed in someone else's codebase, fixed a complex form, and figured out the API - really appreciate how fast he moved! | Швидко розібрався в чужому коді, виправив складну форму та розібрався з API — дуже ціную, як швидко він працював! |

### Yevhen Leo (`7yy3ie3orff1IjzaduIp3H`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | Freelancehunt Client | Клієнт Freelancehunt |
| feedback | Bohdan completed the project excellently. We recommend him as a specialist. | Богдан чудово виконав проєкт. Рекомендуємо його як спеціаліста. |

### Georgy Mechev (`7yy3ie3orff1IjzaduIp7G`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | Freelancehunt Client | Клієнт Freelancehunt |
| feedback | A true high-level professional! Highly recommend. Nobody else could solve it, but he did - and for a third of what other developers on this platform were asking! | Справжній професіонал найвищого рівня! Дуже рекомендую. Ніхто інший не зміг це вирішити, а він зміг — і за третину тієї ціни, яку просили інші розробники на цій платформі! |

### Aleksey Oleynik (`7yy3ie3orff1IjzaduIpBF`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | Freelancehunt Client | Клієнт Freelancehunt |
| feedback | Really enjoyed working with Bohdan - he grasped the task immediately, was always responsive, and clearly knows his craft at a high level. Grateful for the collaboration! | Було дуже приємно працювати з Богданом — він одразу зрозумів завдання, завжди був на зв'язку й, очевидно, дуже високо володіє своєю справою. Вдячний за співпрацю! |

### Yuliya Konoplitskaya (`7yy3ie3orff1IjzaduIpFE`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | 4K-SOFT | 4K-SOFT (leave empty) |
| feedback | Very happy with our collaboration with Bohdan. Everything was delivered on time and to a high standard, and he was easy to reach throughout. We'll definitely work with him again. | Дуже задоволені співпрацею з Богданом. Усе було виконано вчасно та на високому рівні, а зв'язатися з ним було легко протягом усього часу. Обов'язково працюватимемо з ним знову. |

### Tanja Tverdushka (`7yy3ie3orff1IjzaduIpNC`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | Freelancehunt Client | Клієнт Freelancehunt |
| feedback | Professional approach, pleasant communication. Highly recommend working with him! | Професійний підхід, приємне спілкування. Дуже рекомендую працювати з ним! |

### Pavel Mokrinsky (`7yy3ie3orff1IjzaduIpRB`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | Freelancehunt Client | Клієнт Freelancehunt |
| feedback | Fast, professional JavaScript work integrating a third-party API. Highly recommend. | Швидка, професійна робота на JavaScript з інтеграції стороннього API. Дуже рекомендую. |

### Alex Black (`7yy3ie3orff1IjzaduIpVA`)

| Field | English | Ukrainian draft |
|---|---|---|
| company | Freelancehunt Client | Клієнт Freelancehunt |
| feedback | A pleasure to work with a true professional! Always available and responsive. | Одне задоволення працювати зі справжнім професіоналом! Завжди на зв'язку та швидко відповідає. |

---

## Import with the script

Instead of pasting by hand you can write all the Ukrainian fields with `scripts/sanity-import-uk.mjs`. It reads `docs/sanity-ukrainian-content.json`, which is generated from this file.

### 1. Review and edit

- Edit the Ukrainian drafts in the tables and code blocks above (this file is the source of truth). A Ukrainian cell ending in `(leave empty ...)` is not written.
- Regenerate the JSON after every edit: `node scripts/build-sanity-uk-json.mjs`. (You may also edit the JSON directly, but the next regeneration overwrites it.)

### 2. Set the environment variables

The script never reads tokens from files. Export them in your shell for the run only. The token needs **Editor** permission (create it in sanity.io/manage, project, API, Tokens) and is only needed for `--apply`.

PowerShell:

```powershell
$env:SANITY_PROJECT_ID = "<your project id>"
$env:SANITY_DATASET = "production"          # optional, this is the default
$env:SANITY_WRITE_TOKEN = "<editor token>"  # only for --apply
```

Git Bash:

```bash
export SANITY_PROJECT_ID="<your project id>"
export SANITY_DATASET="production"          # optional, this is the default
export SANITY_WRITE_TOKEN="<editor token>"  # only for --apply
```

### 3. Dry run, then apply

```bash
node scripts/sanity-import-uk.mjs                 # dry run: prints a diff table, writes nothing
node scripts/sanity-import-uk.mjs --apply         # writes the new Uk fields
```

Options: `--only <documentId>` (one document), `--overwrite` (also replace Uk fields that already have a value; by default they are skipped and reported), `--help`. The script only sets the listed Uk fields on existing published documents. It never creates documents and never touches the English fields. If a write fails, the exit code is non-zero.

### 4. After the import

- If the script warns that a `drafts.<id>` version exists, publish or discard that draft in the Studio. Only the published document is patched, so publishing a stale draft later would overwrite the imported text.
- Open the Ukrainian version of the site and check the content.
- The Studio must be restarted (`npm start` in `backend/`) or redeployed (`npx sanity deploy`) before the **(UA)** fields show up in its UI. This is not needed for the script, since API writes do not depend on the Studio.
