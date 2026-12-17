"""Обход гео-блокировки DNS в этой сети.

В некоторых сетях api.themoviedb.org и image.tmdb.org резолвятся в 127.0.0.1.
Модуль проверяет это и подменяет адреса на реальные, полученные через
DNS-over-HTTPS (публичный Google DNS) с американским EDNS-подсетью.

Если сеть нормальная — модуль ничего не меняет.

Внимание: это особенность текущей сети, а не часть логики MovieMatch.
"""

import socket

import requests

API_HOST = "api.themoviedb.org"
IMG_HOST = "image.tmdb.org"

# Резервные адреса на случай, если DoH недоступен.
FALLBACK = {
    API_HOST: ["3.170.19.104", "3.170.19.106", "3.170.19.94", "3.170.19.97"],
    IMG_HOST: ["185.93.1.249"],
}


def resolve_via_doh(name):
    """Получаем A-записи через публичный DNS-over-HTTPS."""
    response = requests.get(
        "https://dns.google/resolve",
        params={
            "name": name,
            "type": "A",
            "edns_client_subnet": "8.8.8.8/24",
        },
        timeout=10,
    )
    response.raise_for_status()
    return [
        item["data"]
        for item in response.json().get("Answer", [])
        if item.get("type") == 1 and item.get("data") != "127.0.0.1"
    ]


def apply():
    """Возвращает True, если адреса были подменены."""
    try:
        current = socket.gethostbyname(API_HOST)
    except socket.gaierror:
        current = ""

    if current != "127.0.0.1":
        return False  # DNS работает нормально — ничего трогать не надо

    addresses = {}
    for host in (API_HOST, IMG_HOST):
        try:
            found = resolve_via_doh(host)
        except requests.exceptions.RequestException:
            found = []
        addresses[host] = found or FALLBACK[host]

    original = socket.getaddrinfo

    def patched(host, port, family=0, socktype=0, proto=0, flags=0):
        if host in addresses:
            results = []
            for ip in addresses[host]:
                results.append(
                    (socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, int(port)))
                )
            return results
        return original(host, port, family, socktype, proto, flags)

    socket.getaddrinfo = patched
    return True
