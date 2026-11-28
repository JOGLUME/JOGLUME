import hashlib
import os
import re
import tempfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import urlparse

import requests

ROOT = Path(__file__).resolve().parent.parent
COVERS_DIR = ROOT / "capas"
PLATFORMS = ["arcade", "flash", "gb", "gba", "html5", "nes", "psp", "psx", "segaMD", "snes"]
MAX_IMAGE_BYTES = 12 * 1024 * 1024
WORKERS = 16
HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; JoglumeCoverHost/1.0)",
    "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
}

def safe_slug(name):
    value = name.lower().strip()
    value = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", value)
    value = re.sub(r"[^a-z0-9]+", "-", value).strip("-")
    return (value[:90] or "capa")

def image_extension(data):
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if len(data) > 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    if len(data) > 12 and data[4:8] == b"ftyp" and data[8:12] in (b"avif", b"avis"):
        return ".avif"
    if data.startswith(b"BM"):
        return ".bmp"
    return None

def download_cover(item):
    platform, name, url = item
    digest = hashlib.sha256((name + "|" + url).encode("utf-8")).hexdigest()[:10]
    folder = COVERS_DIR / "arquivos" / platform
    folder.mkdir(parents=True, exist_ok=True)
    try:
        with requests.get(url, headers=HEADERS, timeout=(20, 60), stream=True, allow_redirects=True) as response:
            response.raise_for_status()
            length = int(response.headers.get("Content-Length", "0") or 0)
            if length > MAX_IMAGE_BYTES:
                return platform, name, url, None, "imagem excede 12 MB"
            fd, temp_name = tempfile.mkstemp(prefix=".cover-", dir=folder)
            total = 0
            first = b""
            try:
                with os.fdopen(fd, "wb") as output:
                    for chunk in response.iter_content(64 * 1024):
                        if not chunk:
                            continue
                        total += len(chunk)
                        if total > MAX_IMAGE_BYTES:
                            raise ValueError("imagem excede 12 MB")
                        if len(first) < 32:
                            first += chunk[:32 - len(first)]
                        output.write(chunk)
                ext = image_extension(first)
                if not ext or total < 128:
                    raise ValueError("resposta não é uma imagem compatível")
                filename = f"{safe_slug(name)}-{digest}{ext}"
                target = folder / filename
                os.replace(temp_name, target)
                relative = "/" + target.relative_to(ROOT).as_posix()
                return platform, name, url, relative, None
            finally:
                if os.path.exists(temp_name):
                    os.remove(temp_name)
    except Exception as exc:
        return platform, name, url, None, str(exc)[:180]

def main():
    total_found = 0
    total_downloaded = 0
    total_already_local = 0
    failures = []
    summary = []

    for platform in PLATFORMS:
        list_path = COVERS_DIR / platform / "capa.txt"
        if not list_path.exists():
            continue
        original = list_path.read_text(encoding="utf-8-sig")
        lines = original.splitlines()
        pending = []
        parsed = []
        for index, line in enumerate(lines):
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or ":" not in stripped:
                parsed.append((index, line, None))
                continue
            name, url = stripped.split(":", 1)
            name, url = name.strip(), url.strip()
            if not name or not url:
                parsed.append((index, line, None))
                continue
            if url.startswith("/capas/arquivos/"):
                total_already_local += 1
                parsed.append((index, line, (name, url, None)))
            elif url.startswith(("http://", "https://")):
                pending.append((platform, name, url))
                parsed.append((index, line, (name, url, "pending")))
            else:
                parsed.append((index, line, None))

        total_found += len(pending)
        downloaded = {}
        with ThreadPoolExecutor(max_workers=WORKERS) as pool:
            futures = [pool.submit(download_cover, item) for item in pending]
            for future in as_completed(futures):
                p, name, url, local_path, error = future.result()
                if local_path:
                    downloaded[(name, url)] = local_path
                    total_downloaded += 1
                else:
                    failures.append(f"{p} | {name} | {error}")

        rewritten = []
        for _, original_line, entry in parsed:
            if entry is None:
                rewritten.append(original_line)
                continue
            name, url, state = entry
            if state == "pending":
                local_path = downloaded.get((name, url))
                rewritten.append(f"{name}: {local_path or url}")
            else:
                rewritten.append(original_line)
        new_text = "\n".join(rewritten).rstrip() + "\n"
        if new_text != original:
            list_path.write_text(new_text, encoding="utf-8")
        summary.append(f"{platform}: {len(pending)} links externos, {len(downloaded)} hospedados localmente")

    report = [
        "RELATÓRIO DE HOSPEDAGEM DE CAPAS — JOGLUME",
        f"Links externos encontrados: {total_found}",
        f"Capas baixadas e hospedadas: {total_downloaded}",
        f"Capas que já estavam locais: {total_already_local}",
        f"Falhas: {len(failures)}",
        "",
        *summary,
    ]
    if failures:
        report += ["", "LINKS QUE CONTINUAM EXTERNOS POR FALHA NO DOWNLOAD:", *failures]
    (COVERS_DIR / "relatorio-hosting.txt").write_text("\n".join(report) + "\n", encoding="utf-8")
    print("\n".join(report))
    print("Os links que falharam permanecem externos para não quebrar as capas.")

if __name__ == "__main__":
    main()
