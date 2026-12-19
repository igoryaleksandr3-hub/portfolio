# Portfolio 2.0 — Фатнев Михаил

**Автор:** Фатнев Михаил  
**Сайт:** https://igoryaleksandr3-hub.github.io/portfolio/  
**Репозиторий:** https://github.com/igoryaleksandr3-hub/portfolio

## О проекте

Portfolio 2.0 — мой личный сайт-портфолио, собранный в рамках курса **AI Level UP**.
В нём собраны пять учебных проектов, мои навыки, путь в разработке и планы на будущее.
Сайт адаптируется под телефон и компьютер, поддерживает светлую и тёмную тему,
фильтрацию проектов по категориям и анимации появления карточек при прокрутке.

## Мои проекты

1. **Мой первый сайт** — первая личная страница «Сайт для меня»: HTML, CSS, JavaScript,
   переключение темы с сохранением в `localStorage`, кнопка «Творения» и пасхалка.
   Код: https://github.com/igoryaleksandr3-hub/portfolio

2. **Flappy Bird+ Deluxe** — браузерная игра на JavaScript и Canvas API: прыжки,
   препятствия, монеты, случайные события, рост сложности и сохранение рекорда
   в `localStorage`.
   Код: https://github.com/igoryaleksandr3-hub/portfolio/tree/main/projects/flappy-bird  
   Демо: https://igoryaleksandr3-hub.github.io/portfolio/projects/flappy-bird/

3. **Habit RPG** — трекер привычек в стиле RPG: опыт, уровни, дерево навыков,
   ежедневные, еженедельные и ежемесячные квесты, стрики и сохранение прогресса
   в `localStorage` и JSON.
   Код: https://github.com/igoryaleksandr3-hub/portfolio/tree/main/projects/habit-rpg  
   Демо: https://igoryaleksandr3-hub.github.io/portfolio/projects/habit-rpg/

4. **Telegram Smart Tasks / Smart Tracker** — трекер привычек с веб-интерфейсом
   и Telegram-ботом. Пользователь добавляет привычки, отмечает выполнение, видит
   статистику за 7 дней и серию 🔥 Streak. Данные хранятся в Google Sheets.
   Код: https://github.com/igoryaleksandr3-hub/portfolio/tree/main/projects/telegram-smart-tasks  
   Web App: https://script.google.com/macros/s/AKfycbxmPFAlUnDG5sL-E-o5ihS4-Pd3nK0pkgQSzbvdLZlOIM7Ju0EkrDYeMxWqugogKV7e2A/exec  
   Демо-видео: https://github.com/igoryaleksandr3-hub/portfolio/blob/main/projects/telegram-smart-tasks/demo.mp4

5. **MovieMatch** — Streamlit-приложение для подбора фильмов через TMDB API.
   Есть фильтры по настроению, компании, рейтингу, году, длительности и языку,
   режим «Удиви меня», избранное, трейлеры и сортировка рекомендаций.
   Код: https://github.com/igoryaleksandr3-hub/portfolio/tree/main/projects/moviematch

## Технологии

- **Frontend:** HTML5, CSS3, JavaScript, Canvas API, DOM, события, `localStorage`, JSON.
- **Python:** Python 3, Streamlit, `requests`, REST API (TMDB), `python-dotenv`.
- **Автоматизация:** Google Apps Script, Google Sheets, Telegram Bot API, HTTP.
- **Инструменты:** Git, GitHub, GitHub Pages, VS Code, AI-помощники в разработке.

## Структура проекта

```text
portfolio/
├── index.html
├── style.css
├── script.js
├── README.md
├── .gitignore
├── images/
│   └── projects/
│       ├── project-1.png
│       ├── project-2.png
│       ├── project-3.png
│       ├── project-4.png
│       └── project-5.png
└── projects/
    ├── flappy-bird/
    │   └── index.html
    ├── habit-rpg/
    │   └── index.html
    ├── telegram-smart-tasks/
    │   ├── Code.gs
    │   ├── Index.html
    │   ├── README.md
    │   ├── demo.mp4
    │   ├── screenshot-1.png
    │   ├── screenshot-2.png
    │   └── web-app-link.txt
    └── moviematch/
        ├── app.py
        ├── check_api.py
        ├── dns_fix.py
        ├── regression_demo.py
        ├── requirements.txt
        ├── requirements-ml.txt
        ├── .env.example
        ├── .gitignore
        ├── README.md
        ├── screenshot.png
        └── demo.mp4
```

## Как запустить

### Портфолио

Открой `index.html` в браузере или запусти локальный сервер:

```bash
python -m http.server 8000
```

Затем открой `http://localhost:8000/`.

### MovieMatch

```bash
cd projects/moviematch
pip install -r requirements.txt
```

Создай файл `.env` по образцу `.env.example` и добавь свой TMDB-токен:

```env
TMDB_TOKEN=your_tmdb_read_access_token_here
```

Запусти:

```bash
python -m streamlit run app.py
```

### Telegram Smart Tasks

Проект работает на Google Apps Script и Google Sheets. Исходники лежат в
`projects/telegram-smart-tasks/`. Токен Telegram хранится в Script Properties,
а не в коде. Публичная демонстрация доступна по ссылке Web App выше.

## Что я улучшил самостоятельно

1. **Сменил цветовую схему сайта** с фиолетовой на сине-бирюзовую: обновил
   переменные `--accent`, `--accent-2` и `--accent-fill`, проверил контраст
   в светлой и тёмной теме.
2. **Добавил кнопку «Наверх»**: она появляется после прокрутки страницы
   и плавно возвращает к началу.
3. **Добавил секцию «Как я использую AI»**: три карточки о генерации идей,
   проверке кода и ручной доработке результата.

## Использование AI

AI помогал придумывать структуру сайта, писать черновой код, объяснять сложные
места и находить ошибки. Я проверял результат в браузере, переписывал тексты
под свои реальные проекты и вносил самостоятельные изменения в оформление
и содержание сайта. Все технологии в портфолио указаны по фактически выполненным
работам.

## Ссылки

- Сайт: https://igoryaleksandr3-hub.github.io/portfolio/
- Репозиторий: https://github.com/igoryaleksandr3-hub/portfolio
- GitHub: https://github.com/igoryaleksandr3-hub
- Telegram: https://t.me/Mihail_fatnev
