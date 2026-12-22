"""Шаг 3 практики: проверяем, что токен работает и API отвечает 200.

Запуск: python check_api.py
"""

import os

import requests
from dotenv import load_dotenv

import dns_fix

load_dotenv()
dns_fix.apply()

token = os.getenv("TMDB_TOKEN")

if not token or token.strip().lower().startswith(("вставь", "сюда", "your_")):
    raise SystemExit(
        "Сначала вставь свой API Read Access Token в файл .env:\n"
        "<твой_новый_TMDB_TOKEN> (см. README.md, раздел «Как получить токен»)"
    )

url = "https://api.themoviedb.org/3/discover/movie"

headers = {
    "Authorization": f"Bearer {token}",
    "accept": "application/json",
}

params = {
    "language": "ru-RU",
    "sort_by": "popularity.desc",
    "vote_average.gte": 7,
    "vote_count.gte": 300,
}

response = requests.get(url, headers=headers, params=params, timeout=10)

print("Status:", response.status_code)
response.raise_for_status()

data = response.json()
print("Всего результатов:", data.get("total_results"))
print("Первый фильм:")
print(data["results"][0])

print("\nПоля, которые использует MovieMatch:")
for field in ("title", "overview", "vote_average", "vote_count", "poster_path",
              "release_date", "genre_ids", "id"):
    print(f" - {field}: {data['results'][0].get(field)}")
