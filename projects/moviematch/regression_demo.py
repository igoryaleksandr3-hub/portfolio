"""Университетский мини-эксперимент: линейная регрессия «бюджет -> сборы».

Это уже настоящая ML-модель: model.fit() обучается на примерах,
model.predict() делает прогноз, MAE показывает среднюю ошибку.

Запуск: python regression_demo.py
"""

import os

import matplotlib
import matplotlib.pyplot as plt
import pandas as pd
import requests
from dotenv import load_dotenv
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

import dns_fix

# Без графического окружения сохраняем рисунок в файл.
matplotlib.use("Agg")

load_dotenv()
dns_fix.apply()
TOKEN = os.getenv("TMDB_TOKEN")

if not TOKEN or TOKEN.strip().lower().startswith(("вставь", "сюда", "your_")):
    raise SystemExit("Вставь TMDB_TOKEN в файл .env перед запуском.")

headers = {
    "Authorization": f"Bearer {TOKEN}",
    "accept": "application/json",
}

discover_url = "https://api.themoviedb.org/3/discover/movie"

params = {
    "language": "ru-RU",
    "sort_by": "popularity.desc",
    "vote_count.gte": 1000,
}

response = requests.get(discover_url, headers=headers, params=params, timeout=10)
response.raise_for_status()

movies = response.json()["results"]

rows = []
for movie in movies[:20]:
    details_url = "https://api.themoviedb.org/3/movie/" + str(movie["id"])
    details = requests.get(
        details_url, headers=headers, timeout=10
    ).json()

    budget = details.get("budget", 0)
    revenue = details.get("revenue", 0)

    if budget > 0 and revenue > 0:
        rows.append({
            "title": details["title"],
            "budget": budget,
            "revenue": revenue,
        })

df = pd.DataFrame(rows)
print(df)

if df.empty:
    raise SystemExit("Не нашлось фильмов с известными бюджетом и сборами.")

X = df[["budget"]]
y = df["revenue"]

model = LinearRegression()
model.fit(X, y)                       # обучение на примерах

predictions = model.predict(X)         # использование обученной модели

print("MAE:", mean_absolute_error(y, predictions))

plt.scatter(df["budget"], df["revenue"])
plt.plot(df["budget"], predictions, color="red")
plt.xlabel("Budget")
plt.ylabel("Revenue")
plt.title("Budget → Revenue")
plt.tight_layout()
plt.savefig("budget_vs_revenue.png", dpi=120)
print("График сохранён: budget_vs_revenue.png")

# ВАЖНО: корреляция не означает причинность.
# Один бюджет не объясняет успех фильма — это демонстрация принципа.
