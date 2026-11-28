import os
import subprocess
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
COVERS = ROOT / "capas"
ASSETS = COVERS / "arquivos"
BASE_COMMIT = "a47b0e2939b1bac4292bd3fe9796463e6a6ae9ef"
PLATFORMS = ["arcade", "gb", "gba", "nes", "psp", "psx", "segaMD", "snes"]
LOCAL_PLATFORMS = {"flash", "html5"}

def restore_external_lists():
    for platform in PLATFORMS:
        path = COVERS / platform / "capa.txt"
        result = subprocess.run(
            ["git", "show", f"{BASE_COMMIT}:capas/{platform}/capa.txt"],
            cwd=ROOT, check=True, capture_output=True
        )
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(result.stdout)

def remove_unwanted_assets():
    if not ASSETS.exists():
        return
    for folder in ASSETS.iterdir():
        if folder.is_dir() and folder.name not in LOCAL_PLATFORMS:
            import shutil
            shutil.rmtree(folder)
        elif folder.is_file():
            folder.unlink()

def optimize_image(path):
    try:
        with Image.open(path) as source:
            image = ImageOps.exif_transpose(source)
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGBA" if "transparency" in image.info else "RGB")
            image.thumbnail((720, 720), Image.Resampling.LANCZOS)
            target = path.with_suffix(".webp")
            temp = target.with_name(target.stem + ".tmp.webp")
            image.save(temp, "WEBP", quality=80, method=6)
            if temp.stat().st_size < path.stat().st_size:
                if target != path:
                    path.unlink()
                os.replace(temp, target)
                return target, True
            temp.unlink(missing_ok=True)
            return path, False
    except Exception:
        return path, False

def rewrite_list(platform):
    list_path = COVERS / platform / "capa.txt"
    if not list_path.exists():
        return
    lines = list_path.read_text(encoding="utf-8-sig").splitlines()
    output = []
    for line in lines:
        if ":" not in line:
            output.append(line)
            continue
        name, value = line.split(":", 1)
        url = value.strip()
        prefix = f"/capas/arquivos/{platform}/"
        if url.startswith(prefix):
            file_path = ROOT / url.lstrip("/")
            webp_path = file_path.with_suffix(".webp")
            if webp_path.exists():
                url = "/" + webp_path.relative_to(ROOT).as_posix()
        output.append(f"{name.strip()}: {url}" if name.strip() and url else line)
    list_path.write_text("\n".join(output).rstrip() + "\n", encoding="utf-8")

def main():
    restore_external_lists()
    remove_unwanted_assets()
    before = after = converted = 0
    for platform in sorted(LOCAL_PLATFORMS):
        folder = ASSETS / platform
        if not folder.exists():
            continue
        for path in list(folder.iterdir()):
            if not path.is_file():
                continue
            before += path.stat().st_size
            final_path, changed = optimize_image(path)
            after += final_path.stat().st_size
            converted += int(changed)
        rewrite_list(platform)
    report = [
        "OTIMIZAÇÃO DE CAPAS — JOGLUME",
        "Capas locais mantidas: HTML5 e Flash",
        "Capas GBA, SNES e demais sistemas: links externos restaurados; cópias locais removidas.",
        f"Arquivos convertidos/otimizados: {converted}",
        f"Tamanho antes (Flash + HTML5): {before / 1048576:.2f} MB",
        f"Tamanho depois (Flash + HTML5): {after / 1048576:.2f} MB",
        f"Economia: {(before - after) / 1048576:.2f} MB",
    ]
    (COVERS / "relatorio-otimizacao.txt").write_text("\n".join(report) + "\n", encoding="utf-8")
    print("\n".join(report))

if __name__ == "__main__":
    main()
