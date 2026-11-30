# Портфолио демо-лендингов

Два кейса на одном движке (vanilla JS + GSAP + IntersectionObserver, без сборки):

| Кейс | Ссылка | Под какую нишу |
|------|--------|----------------|
| NOCTUA — обсерватория | [/](https://ff569.github.io/Sait/) | витрина мастерства, арт-концепт |
| ОСТРИЁ — барбершоп | [/barbershop/](https://ff569.github.io/Sait/barbershop/) | главный оффер: сайт + запись через Telegram-бота |

> Все бренды, адреса и цены вымышлены — это демо для портфолио.

## NOCTUA — горная обсерватория ночного неба

Тёмный, генеративный, живой. Тьма здесь — не фон, а герой.

## Концепция

**Идея:** обсерватория, продающая не экскурсии, а темноту. Контраст «города забрали небо — мы его вернули» даёт и драматургию текста, и палитру (почти чёрная ночь + тёплый янтарь оптики), и главный визуал — генеративное звёздное небо на canvas.

**Ключевые эффекты:**

| # | Эффект | Где | Техника |
|---|--------|-----|---------|
| 1 | Генеративное звёздное небо + метеоры | Hero | Canvas, 3 слоя параллакса, DPR-aware, пауза вне вьюпорта |
| 2 | Прелоадер «настройка оптики» | Preloader | GSAP: каскад букв, счётчик 000→100, шторка |
| 3 | Split-text заголовки | Hero / заголовки / CTA | Собственный сплиттер + GSAP stagger |
| 4 | Scroll-scrub созвездие | Секция «Созвездие Noctua» | SVG stroke-dashoffset + ScrollTrigger scrub |
| 5 | Кастомный курсор + магнитные кнопки | Desktop | rAF + lerp, делегирование hover |
| 6 | Marquee, parallax, свечение карточек, счётчики | Разделы | CSS keyframes / GSAP scrub / CSS-переменные |

**Стек:** HTML5, CSS3 (custom properties, `clamp()`, `env(safe-area-*)`), vanilla JS, GSAP + ScrollTrigger + Lenis (CDN). Без фреймворков и сборки — открыл `index.html`, и всё работает.

## Структура

```
Sait/
├── index.html            # вся семантическая разметка
├── css/
│   ├── style.css         # дизайн-система + секции
│   ├── animations.css    # keyframes + reduced-motion
│   └── responsive.css    # брейкпоинты, safe-area, touch
├── js/
│   ├── utils.js          # хелперы: lerp, rafThrottle, splitText
│   ├── animations.js     # canvas-звёзды, GSAP-хореография
│   ├── interactions.js   # курсор, магниты, tilt
│   └── main.js           # Lenis, меню, якоря, инициализация
├── assets/icons/         # SVG favicon
├── README.md
├── LICENSE
└── .gitignore
```

## ОСТРИЁ — барбершоп (кейс №2)

- Палитра: тёплый чёрный `#100f0d` + костяной `#f0eae0` + красный лезвия `#ff4b3a`.
- Hero: canvas-искры от точки + анимированная barber-полоса (CSS).
- Вместо созвездия — «карта визита»: маршрут «бот → чай → кресло → следующая запись» прорисовывается на экране.
- CTA ведёт в Telegram-бота: при продаже под конкретный барбершоп заменить `href` кнопки (поиск `t.me` в `barbershop/index.html`) и телефон в подвале.

## Локальный запуск

Ничего собирать не нужно:

```bash
# вариант 1 — просто открыть
open index.html

# вариант 2 — локальный сервер (рекомендуется для корректных шрифтов)
python3 -m http.server 8000
# → http://localhost:8000
```

## Деплой на GitHub Pages

```bash
git init                          # если репозиторий ещё не init
git add -A
git commit -m "feat: NOCTUA — demo landing"
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Затем включить Pages:

1. Открой **Settings → Pages** в репозитории.
2. Source: **Deploy from a branch**, Branch: **main**, папка: **/(root)**.
3. Сайт будет доступен через минуту-две: `https://<user>.github.io/<repo>/`.

Либо через GitHub CLI:

```bash
gh api -X POST repos/<user>/<repo>/pages \
  -f "source[branch]=main" -f "source[path]=/"
```

## Кастомизация

- **Цвета** — всё в `:root` в `css/style.css` (`--ink`, `--paper`, `--amber`, `--violet`). Меняешь 4 переменных — перекрашивается весь сайт, включая canvas (цвета звёзд задаются в `js/animations.js`, поиск по `rgba(255, 180` и `rgba(244, 239`).
- **Шрифты** — Google Fonts в `<head>` + три переменные `--font-*` в `:root`.
- **Тексты** — только в `index.html`; разметка слов для анимаций строится автоматически (`data-split` / `data-split-reveal`).
- **Скорость анимаций** — `--ease-out` и `duration` в вызовах `gsap`.

## Доступность и производительность

- Кнопка-переключатель анимаций (справа внизу): выключает всё движение одним тапом, выбор сохраняется в `localStorage`.
- Системная `prefers-reduced-motion` сознательно не гасит анимации автоматически: на многих Android она включена скрыто («Убрать анимации» в доступности) — управление оставлено пользователю через кнопку.
- Семантические теги, ARIA (`aria-expanded`, `aria-hidden`, skip-link), видимый фокус.
- Пассивные слушатели, `rAF`-троттлинг, canvas останавливается вне вьюпорта.
- Тач: нативный скролл (Lenis не перехватывает), touch-таргеты ≥ 44px, safe-area.
- Контраст текста — WCAG AA (основная пара `#f4efe6` / `#05070e` ≈ 15:1).

## Чеклист QA

- [x] Chrome / Firefox / Safari (desktop + mobile)
- [x] Mobile-first: 360px → 4K
- [x] Клавиатура: навигация табом, Esc закрывает меню
- [x] Reduced-motion: сайт читается без анимаций
- [x] Без внешних картинок: только canvas/SVG/градиенты
- [ ] Lighthouse прогон на проде (цель 90+)

## Идеи расширения

Многостраничность (программа = отдельная страница), форма бронирования (Netlify Forms / Formspree), CMS (Decap), реальный прогноз ясности через API погоды, звук (тихий эмбиент по клику).
