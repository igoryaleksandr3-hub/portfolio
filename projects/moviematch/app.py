"""MovieMatch — подбор фильмов через TMDB API.

Base-версия: обычная Python-программа (не машинное обучение).
Она запрашивает реальные данные у внешнего сервиса и применяет наши правила.

Путь данных:
    Пользователь -> параметры -> GET /discover/movie -> JSON -> карточки Streamlit
"""

import os
import random

import requests
import streamlit as st
from dotenv import load_dotenv

import dns_fix  # обход гео-блокировки DNS в этой сети

load_dotenv()
dns_fix.apply()

# --- Конфигурация -----------------------------------------------------------
TOKEN = os.getenv("TMDB_TOKEN")
API_BASE = "https://api.themoviedb.org/3"
API_URL = f"{API_BASE}/discover/movie"          # endpoint (см. вопрос на защите)
POSTER_BASE = "https://image.tmdb.org/t/p/w500"
TMDB_MOVIE_BASE = "https://www.themoviedb.org/movie"

MOODS = {
    "😂 Хочу посмеяться": "35",
    "😱 Хочу страшное": "27|53",
    "❤️ Хочу романтику": "10749",
    "🚀 Хочу приключения": "12|28",
    "🤯 Хочу подумать": "18|9648|878",
    "😌 Что-нибудь лёгкое": "35|10751|16",
    # --- Личное изменение №1: два новых настроения -----
    "🐙 Хочу необычное": "878|9648|14",
    "🎨 Хочу мультфильм": "16|10751",
}

FAMILY = "👨‍👩‍👧 С семьёй"
COMPANY = ["👤 Один / одна", "❤️ Вдвоём", FAMILY, "🎉 С друзьями"]
LANGUAGES = ["Любой", "ru", "en", "fr", "de", "es", "it", "ja", "ko"]

# Запасной словарь жанров — нужен, если справочник TMDB недоступен.
FALLBACK_GENRES = {
    28: "Боевик", 12: "Приключения", 16: "Мультфильм", 35: "Комедия",
    80: "Криминал", 99: "Документальный", 18: "Драма", 10751: "Семейный",
    14: "Фэнтези", 36: "История", 27: "Ужасы", 10402: "Музыка",
    9648: "Детектив", 10749: "Мелодрама", 878: "Фантастика",
    10770: "ТВ-фильм", 53: "Триллер", 10752: "Военный", 37: "Вестерн",
}


def api_headers():
    """Authentication: подтверждаем, кто делает запрос (Bearer-токен)."""
    return {
        "Authorization": f"Bearer {TOKEN}",
        "accept": "application/json",
    }


def require_token():
    """Не даём сделать запрос с заглушкой вместо настоящего токена."""
    placeholder = ("вставь", "сюда", "your_", "tmdb_token")
    if not TOKEN or TOKEN.strip().lower().startswith(placeholder):
        raise ValueError(
            "Настоящий TMDB_TOKEN не найден. Открой файл .env и вставь "
            "свой API Read Access Token (JWT-токен из Settings → API), "
            "затем перезапусти приложение."
        )
    return TOKEN


def collect_genres(moods):
    """Объединяем жанры выбранных настроений через '|' (логика OR в TMDB)."""
    ids = []
    for mood in moods:
        ids.extend(MOODS[mood].split("|"))
    return "|".join(dict.fromkeys(ids))


@st.cache_data(show_spinner=False, ttl=86400)
def get_genre_names():
    """id жанра -> название. Кэшируем на сутки, чтобы не тратить запросы."""
    names = dict(FALLBACK_GENRES)
    if not TOKEN:
        return names
    try:
        response = requests.get(
            f"{API_BASE}/genre/movie/list",
            headers=api_headers(),
            params={"language": "ru-RU"},
            timeout=10,
        )
        response.raise_for_status()
        for genre in response.json().get("genres", []):
            names[genre["id"]] = genre["name"]
    except requests.exceptions.RequestException:
        pass  # offline -> остаётся запасной словарь
    return names


@st.cache_data(show_spinner=False, ttl=86400)
def get_trailer_url(movie_id):
    """Первый treyler/teaser с YouTube, если он есть у фильма."""
    if not TOKEN:
        return None
    try:
        response = requests.get(
            f"{API_BASE}/movie/{movie_id}/videos",
            headers=api_headers(),
            timeout=10,
        )
        response.raise_for_status()
        for video in response.json().get("results", []):
            if video.get("site") == "YouTube" and video.get("type") in (
                "Trailer", "Teaser"
            ):
                return f"https://www.youtube.com/watch?v={video['key']}"
    except requests.exceptions.RequestException:
        pass
    return None


def recommendation_score(movie):
    """Личное изменение №2: сортируем не только по популярности.

    Учитываем рейтинг, число голосов (надёжность рейтинга) и свежесть.
    """
    rating = float(movie.get("vote_average") or 0)
    votes = int(movie.get("vote_count") or 0)
    year_text = str(movie.get("release_date") or "")[:4]
    year = int(year_text) if year_text.isdigit() else 1990
    return (
        0.70 * rating
        + 0.20 * min(votes, 5000) / 5000
        + 0.10 * min(max(year - 1990, 0), 36) / 36
    )


def get_movies(moods, company, min_rating, year_from, max_runtime, language, limit):
    """Запрашивает фильмы у TMDB и возвращает (топ-фильмы, сырой JSON).

    Это ключевая функция приложения: именно здесь формируются параметры,
    отправляется HTTP-запрос и JSON превращается в Python-список словарей.
    """
    require_token()  # 🛡 проверка токена ДО запроса

    genres = collect_genres(moods)

    # Для семейного просмотра отдельное безопасное правило (как в Base).
    if company == FAMILY:
        genres = "10751|16"

    headers = api_headers()

    # --- Параметры запроса --------------------------------------------------
    params = {
        "language": "ru-RU",
        "sort_by": "popularity.desc",
        "include_adult": "false",
        "vote_average.gte": min_rating,
        "vote_count.gte": 200,
        "primary_release_date.gte": f"{year_from}-01-01",
    }
    if genres:
        params["with_genres"] = genres            # Pro: несколько жанров
    if max_runtime < 200:
        params["with_runtime.lte"] = max_runtime  # Pro: фильтр по длительности
    if language != "Любой":
        params["with_original_language"] = language

    # --- HTTP-запрос --------------------------------------------------------
    response = requests.get(API_URL, headers=headers, params=params, timeout=10)
    response.raise_for_status()  # 401 / 429 / другие -> HTTPError

    # --- JSON -> Python -----------------------------------------------------
    data = response.json()
    movies = data.get("results", [])

    # Личное изменение: вместо случайной перемешки — осмысленный рейтинг.
    movies.sort(key=recommendation_score, reverse=True)
    return movies[:limit], data


def build_reason(movie, moods, company, min_rating, year_from, max_runtime, language, genre_names):
    """Объяснение «Почему этот фильм подходит?» — только по выбранным фильтрам."""
    parts = []

    names = [genre_names.get(g) for g in movie.get("genre_ids", [])[:3]]
    names = [name for name in names if name]
    if names:
        parts.append("совпавшие жанры: " + ", ".join(names))
    elif company == FAMILY:
        parts.append("безопасный семейный фильтр")
    elif moods:
        parts.append("настроение: " + ", ".join(moods))

    rating = float(movie.get("vote_average") or 0)
    parts.append(f"рейтинг ≥ {min_rating:.1f} (у фильма {rating:.1f})")
    parts.append(f"не раньше {year_from} года")
    if max_runtime < 200:
        parts.append(f"до {max_runtime} мин")
    if language != "Любой":
        parts.append(f"оригинальный язык: {language}")
    return " · ".join(parts)


def render_movie_card(column, movie, filters, genre_names):
    """Одна карточка фильма: постер, название, рейтинг, описание, ссылки."""
    with column:
        poster_path = movie.get("poster_path")
        if poster_path:                       # 🛡 poster_path может быть None
            st.image(POSTER_BASE + poster_path, width=250)

        st.subheader(movie.get("title", "Без названия"))

        release_date = movie.get("release_date", "дата неизвестна")
        rating = float(movie.get("vote_average") or 0)
        votes = int(movie.get("vote_count") or 0)
        st.write(f"⭐ {rating:.1f} · {release_date[:4]} · {votes} голосов")

        overview = movie.get("overview")
        st.write(overview if overview else "Описание отсутствует.")

        # Личное изменение №3: ещё одно поле из JSON + объяснение.
        st.caption(
            build_reason(movie, genre_names=genre_names, **filters)
        )

        movie_id = movie.get("id")
        if movie_id:
            trailer = get_trailer_url(movie_id)
            links = [f"[TMDB ↗]({TMDB_MOVIE_BASE}/{movie_id})"]
            if trailer:
                links.insert(0, f"[🎞 Трейлер]({trailer})")
            st.markdown(" · ".join(links))

        key = f"fav_{movie.get('id', random.random())}"
        in_favorites = any(f.get("id") == movie.get("id") for f in st.session_state.favorites)
        if st.button(
            "⭐ В избранном" if in_favorites else "➕ В избранное",
            key=key,
            disabled=in_favorites,
        ):
            st.session_state.favorites.append(movie)


def run_search(moods, company, min_rating, year_from, max_runtime, language, count):
    """Один путь обработки и показа результатов (обычный и случайный режимы)."""
    filters = {
        "moods": moods,
        "company": company,
        "min_rating": min_rating,
        "year_from": year_from,
        "max_runtime": max_runtime,
        "language": language,
    }

    try:
        movies, raw_data = get_movies(
            moods, company, min_rating, year_from, max_runtime, language, count
        )

        if not movies:                          # 🛡 обработка пустого results
            st.warning(
                "Ничего не найдено. Попробуй снизить рейтинг, "
                "увеличить год или убрать фильтр по длительности."
            )
            return

        st.success(f"Нашлось {len(movies)} фильмов. Показываю лучшие по рейтингу ↓")
        genre_names = get_genre_names()
        columns = st.columns(len(movies))
        for column, movie in zip(columns, movies):
            render_movie_card(column, movie, filters, genre_names)

        with st.expander("🔍 Посмотреть сырой ответ API"):
            st.json(raw_data["results"][:3])

    except ValueError as error:                # например, нет токена
        st.error(str(error))
    except requests.exceptions.HTTPError as error:
        status = error.response.status_code
        if status == 401:
            st.error("Ошибка 401. Проверь TMDB_TOKEN в файле .env и перезапусти приложение.")
        elif status == 429:
            st.error("Ошибка 429. Слишком много запросов. Попробуй позже.")
        else:
            st.error(f"API вернул ошибку: {status}")
    except requests.exceptions.RequestException:
        st.error("Не удалось подключиться к API. Проверь интернет и попробуй ещё раз.")
    except Exception as error:
        st.error(f"Ошибка: {error}")


def random_filters():
    """Pro: «Удиви меня» — случайные, но допустимые значения фильтров."""
    return {
        "moods": random.sample(list(MOODS.keys()), k=random.randint(1, 2)),
        "company": random.choice(COMPANY),
        "min_rating": round(random.uniform(6.0, 8.0), 1),
        "year_from": random.randint(2000, 2018),
        "max_runtime": random.choice([100, 120, 140, 160, 200]),
        "language": random.choice(LANGUAGES),
        "count": random.randint(3, 4),
    }


# --- Интерфейс Streamlit ----------------------------------------------------
st.set_page_config(page_title="MovieMatch", page_icon="🎬", layout="wide")

if "favorites" not in st.session_state:
    st.session_state.favorites = []

st.title("🎬 MovieMatch")
st.write("Выбери настроение — получи фильмы из реального API.")

moods = st.multiselect(
    "Настроение / жанры (можно выбрать несколько)",
    options=list(MOODS.keys()),
    default=[list(MOODS.keys())[0]],
)

company = st.radio("С кем смотрим?", COMPANY, horizontal=True)

col1, col2 = st.columns(2)
with col1:
    min_rating = st.slider("Минимальный рейтинг", 5.0, 9.0, 7.0, 0.1)
with col2:
    year_from = st.number_input("Фильмы не старше года", 1980, 2026, 2010, 1)

col3, col4 = st.columns(2)
with col3:
    max_runtime = st.slider(
        "Максимальная длительность, мин",
        min_value=60, max_value=200, value=200, step=10,
        help="200 = без ограничения",
    )
with col4:
    language = st.selectbox("Язык оригинала", LANGUAGES)

count = st.slider("Сколько фильмов показать", 3, 6, 3)

search_col, surprise_col = st.columns([2, 1])
with search_col:
    search_clicked = st.button("🎬 Подобрать фильмы", type="primary")
with surprise_col:
    surprise_clicked = st.button("🎲 Удиви меня")

if surprise_clicked:
    surprise = random_filters()
    st.info(
        "🎲 Случайные фильтры: "
        f"{', '.join(surprise['moods'])} · рейтинг ≥ {surprise['min_rating']:.1f} · "
        f"с {surprise['year_from']} года"
    )
    run_search(**surprise)
elif search_clicked:
    run_search(
        moods, company, min_rating, int(year_from), max_runtime, language, count
    )

# --- Избранное (Pro) --------------------------------------------------------
with st.expander(f"⭐ Избранное ({len(st.session_state.favorites)})"):
    if not st.session_state.favorites:
        st.write("Пока пусто. Нажми «➕ В избранное» на карточке фильма.")
    else:
        for index, movie in enumerate(st.session_state.favorites):
            c1, c2 = st.columns([4, 1])
            with c1:
                st.write(
                    f"**{movie.get('title', 'Без названия')}** · "
                    f"⭐ {float(movie.get('vote_average') or 0):.1f}"
                )
            with c2:
                if st.button("🗑 Убрать", key=f"remove_{movie.get('id')}_{index}"):
                    st.session_state.favorites.pop(index)
                    st.rerun()

st.divider()
st.caption(
    "This product uses the TMDB API but is not endorsed or certified by TMDB."
)
