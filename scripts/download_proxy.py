#!/usr/bin/env python3
"""Download static assets referenced via yelizariev.github.io/proxy/ into /proxy/"""
import sys
from pathlib import Path
from urllib.parse import urljoin, urlparse
import urllib.request
from html.parser import HTMLParser

PROXY_DIR = Path("proxy")


class AssetExtractor(HTMLParser):
    def __init__(self, base_url: str):
        super().__init__()
        self.base_url = base_url
        self.assets = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for attr in ("src", "href"):
            if attr in attrs and attrs[attr]:
                url = urljoin(self.base_url, attrs[attr])
                # Ищем ссылки на наш proxy
                if "/proxy/" in url and "yelizariev.github.io" in url:
                    self.assets.add(url)
                # Или относительные/прямые ссылки на статику с исходного хоста
                elif any(url.lower().endswith(ext) for ext in (
                    ".js", ".css", ".png", ".jpg", ".jpeg", ".gif", ".svg",
                    ".ico", ".woff", ".woff2", ".ttf", ".eot", ".json", ".webp"
                )):
                    self.assets.add(url)


def download(url: str, dest: Path):
    dest.parent.mkdir(parents=True, exist_ok=True)
    print(f"  ↓ {url}")
    print(f"    → {dest}")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req) as resp, open(dest, "wb") as f:
            f.write(resp.read())
    except Exception as e:
        print(f"    ! Failed: {e}")


def process_source(source_url: str):
    print(f"\n=== Processing: {source_url}")
    parsed = urlparse(source_url)
    host = parsed.netloc

    try:
        req = urllib.request.Request(source_url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req) as resp:
            html = resp.read().decode("utf-8", errors="replace")
    except Exception as e:
        print(f"  ! Failed to fetch HTML: {e}")
        return

    parser = AssetExtractor(source_url)
    parser.feed(html)
    print(f"  Found {len(parser.assets)} assets")

    for asset_url in sorted(parser.assets):
        asset_parsed = urlparse(asset_url)
        
        # Если это уже proxy-URL — берём путь после /proxy/
        if "/proxy/" in asset_url:
            # https://yelizariev.github.io/proxy/host/path → host/path
            path_after_proxy = asset_url.split("/proxy/", 1)[1]
            dest = PROXY_DIR / path_after_proxy
            # Скачиваем с оригинального хоста
            original_url = f"https://{path_after_proxy}"
            download(original_url, dest)
        else:
            # Обычная статика с исходного хоста
            rel_path = asset_parsed.path.lstrip("/")
            dest = PROXY_DIR / host / rel_path
            download(asset_url, dest)


def main():
    sources_file = Path("proxy-sources.txt")
    if not sources_file.exists():
        print("proxy-sources.txt not found")
        sys.exit(1)

    sources = [
        line.strip()
        for line in sources_file.read_text().splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]

    if not sources:
        print("No sources in proxy-sources.txt")
        return

    for url in sources:
        process_source(url)

    print("\nDone.")


if __name__ == "__main__":
    main()
