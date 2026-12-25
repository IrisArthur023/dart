"""Download brand logos from Brandfetch into ui/public/logos/ using .env BRANDFETCH_API_KEY."""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = ROOT / ".env"
OUT_DIR = ROOT / "ui" / "public" / "logos"

BRANDS: dict[str, list[str]] = {
    "google-calendar": ["calendar.google.com", "google.com"],
    "google-sheets": ["sheets.google.com", "google.com"],
    "google-docs": ["docs.google.com", "google.com"],
    "google-slides": ["slides.google.com", "google.com"],
    "google-drive": ["drive.google.com", "google.com"],
    "onedrive": ["onedrive.live.com", "microsoft.com"],
    "microsoft-365": ["microsoft365.com", "microsoft.com"],
    "canva": ["canva.com"],
    "slack": ["slack.com"],
    "notion": ["notion.so"],
    "supabase": ["supabase.com"],
    "linear": ["linear.app"],
    "atlassian": ["atlassian.com"],
}


def read_env_value(key_name: str) -> str:
    if not ENV_PATH.exists():
        raise FileNotFoundError(f".env not found at {ENV_PATH}")
    for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        k, v = stripped.split("=", 1)
        if k.strip() == key_name:
            return v.strip().strip('"').strip("'")
    raise KeyError(f"{key_name} not found in .env")


def pick_best_format(logos: list[dict]) -> tuple[str, str] | None:
    """Prefer icon/symbol marks in SVG, then PNG/WEBP."""
    type_rank = {"icon": 0, "symbol": 1, "logo": 2}
    theme_rank = {"dark": 0, "light": 1, None: 2}
    fmt_rank = {"svg": 0, "png": 1, "webp": 2, "jpeg": 3}

    candidates: list[tuple[tuple[int, int, int], str, str]] = []
    for logo in logos:
        ltype = logo.get("type")
        ltheme = logo.get("theme")
        for fmt in logo.get("formats") or []:
            src = fmt.get("src")
            ext = (fmt.get("format") or "").lower()
            if not src or ext not in fmt_rank:
                continue
            score = (
                type_rank.get(ltype, 9),
                fmt_rank[ext],
                theme_rank.get(ltheme, 9),
            )
            candidates.append((score, src, ext))

    if not candidates:
        return None
    candidates.sort(key=lambda item: item[0])
    _, best_src, best_ext = candidates[0]
    return best_src, best_ext


def fetch_json(url: str, headers: dict[str, str]) -> dict:
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_binary(url: str) -> tuple[bytes, str]:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; GroveLogoFetcher/1.0)"},
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read(), resp.headers.get("Content-Type", "")


def main() -> int:
    api_key = read_env_value("BRANDFETCH_API_KEY")
    if not api_key:
        print("BRANDFETCH_API_KEY is empty in .env", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; GroveLogoFetcher/1.0)",
    }

    manifest: dict[str, str] = {}
    failures: list[str] = []

    for slug, domains in BRANDS.items():
        saved = False
        for domain in domains:
            try:
                data = fetch_json(f"https://api.brandfetch.io/v2/brands/{domain}", headers)
                picked = pick_best_format(data.get("logos") or [])
                if not picked:
                    print(f"[skip] {slug} ({domain}): no logo formats returned")
                    continue
                src, ext = picked
                blob, _ = download_binary(src)
                out_file = OUT_DIR / f"{slug}.{ext}"
                out_file.write_bytes(blob)
                manifest[slug] = f"/logos/{slug}.{ext}"
                print(f"[ok]   {slug} <- {domain} ({ext}, {len(blob)} bytes)")
                saved = True
                break
            except urllib.error.HTTPError as err:
                print(f"[http {err.code}] {slug} ({domain})")
            except Exception as err:
                print(f"[err]  {slug} ({domain}): {type(err).__name__}: {err}")
        if not saved:
            failures.append(slug)

    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"\nSaved {len(manifest)}/{len(BRANDS)} logos to {OUT_DIR}")
    if failures:
        print("Failed:", ", ".join(failures))
    return 0 if manifest else 2


if __name__ == "__main__":
    raise SystemExit(main())
