"""Read-only weather and geocoding API backed by Open-Meteo.

Exposes only:
  GET /api/geocode?q=...
  GET /api/weather?lat=...&lon=...

Run directly with:
  python -m app.api
"""
from __future__ import annotations

import json
import logging
import math
import os
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

logger = logging.getLogger("grove.api")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
UPSTREAM_TIMEOUT_SEC = 5
CACHE_TTL_SEC = 600  # 10 minutes
CACHE_LOCK = threading.Lock()
_weather_cache: dict[tuple[float, float], tuple[float, dict[str, Any]]] = {}
_geocode_cache: dict[str, tuple[float, dict[str, Any]]] = {}


def _fetch_json(url: str) -> dict[str, Any]:
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": "GroveWeatherAPI/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=UPSTREAM_TIMEOUT_SEC) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _cache_get(cache: dict, key: Any) -> dict[str, Any] | None:
    now = time.monotonic()
    with CACHE_LOCK:
        entry = cache.get(key)
        if not entry:
            return None
        expires_at, value = entry
        if now >= expires_at:
            cache.pop(key, None)
            return None
        return value


def _cache_set(cache: dict, key: Any, value: dict[str, Any]) -> None:
    expires_at = time.monotonic() + CACHE_TTL_SEC
    with CACHE_LOCK:
        # Simple bound to prevent unbounded growth in long-running sessions.
        if len(cache) >= 256:
            now = time.monotonic()
            expired = [k for k, (exp, _) in cache.items() if now >= exp]
            for k in expired:
                cache.pop(k, None)
            if len(cache) >= 256:
                cache.pop(next(iter(cache)), None)
        cache[key] = (expires_at, value)


def get_geocode(raw_query: str | None) -> tuple[int, dict[str, Any]]:
    q = (raw_query or "").strip()
    if len(q) < 1 or len(q) > 100:
        return 400, {"error": "Query must be between 1 and 100 characters"}

    cache_key = q.lower()
    cached = _cache_get(_geocode_cache, cache_key)
    if cached is not None:
        return 200, cached

    params = urllib.parse.urlencode(
        {"name": q, "count": 5, "language": "en", "format": "json"}
    )
    url = f"{GEOCODE_URL}?{params}"
    try:
        upstream = _fetch_json(url)
    except Exception as exc:
        logger.exception("Geocoding upstream failed for query=%r: %s", q, exc)
        return 502, {"error": "Weather service unavailable"}

    raw_results = upstream.get("results") or []
    results = [
        {
            "name": item.get("name", ""),
            "country": item.get("country", ""),
            "latitude": item.get("latitude"),
            "longitude": item.get("longitude"),
        }
        for item in raw_results[:5]
        if item.get("latitude") is not None and item.get("longitude") is not None
    ]
    payload = {"results": results}
    _cache_set(_geocode_cache, cache_key, payload)
    return 200, payload


def _parse_coord(value: str | None, min_val: float, max_val: float) -> float | None:
    if value is None or not value.strip():
        return None
    try:
        num = float(value)
    except ValueError:
        return None
    if not math.isfinite(num) or num < min_val or num > max_val:
        return None
    return num


def get_weather(raw_lat: str | None, raw_lon: str | None) -> tuple[int, dict[str, Any]]:
    lat = _parse_coord(raw_lat, -90.0, 90.0)
    lon = _parse_coord(raw_lon, -180.0, 180.0)
    if lat is None or lon is None:
        return 400, {"error": "Valid lat (-90 to 90) and lon (-180 to 180) are required"}

    cache_key = (round(lat, 2), round(lon, 2))
    cached = _cache_get(_weather_cache, cache_key)
    if cached is not None:
        return 200, cached

    params = urllib.parse.urlencode(
        {
            "latitude": cache_key[0],
            "longitude": cache_key[1],
            "current": (
                "temperature_2m,apparent_temperature,relative_humidity_2m,"
                "wind_speed_10m,precipitation,weather_code"
            ),
            "temperature_unit": "celsius",
            "wind_speed_unit": "kmh",
        }
    )
    url = f"{WEATHER_URL}?{params}"
    try:
        upstream = _fetch_json(url)
    except Exception as exc:
        logger.exception("Weather upstream failed for lat=%s lon=%s: %s", lat, lon, exc)
        return 502, {"error": "Weather service unavailable"}

    current = upstream.get("current") or {}
    payload = {
        "temperature": current.get("temperature_2m"),
        "apparentTemperature": current.get("apparent_temperature"),
        "humidity": current.get("relative_humidity_2m"),
        "windSpeed": current.get("wind_speed_10m"),
        "precipitation": current.get("precipitation"),
        "weatherCode": current.get("weather_code"),
    }
    _cache_set(_weather_cache, cache_key, payload)
    return 200, payload


class WeatherAPIHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(parsed.query)

        if parsed.path == "/api/geocode":
            q = query.get("q", [None])[0]
            status, payload = get_geocode(q)
            self._send_json(status, payload)
            return

        if parsed.path == "/api/weather":
            lat = query.get("lat", [None])[0]
            lon = query.get("lon", [None])[0]
            status, payload = get_weather(lat, lon)
            self._send_json(status, payload)
            return

        self._send_json(404, {"error": "Not found"})

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        logger.info("%s - %s", self.address_string(), format % args)


def run_server(host: str | None = None, port: int | None = None) -> None:
    bind_host = host or os.environ.get("WEATHER_API_HOST", "127.0.0.1")
    bind_port = port if port is not None else int(os.environ.get("WEATHER_API_PORT", "8000"))
    server = ThreadingHTTPServer((bind_host, bind_port), WeatherAPIHandler)
    logger.info("Weather API listening on http://%s:%s", bind_host, bind_port)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    run_server()
