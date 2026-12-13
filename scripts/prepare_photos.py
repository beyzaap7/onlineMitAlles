"""Prepares band photos for the site: auto-orient, downscale, strip EXIF.

Usage (run from the repo root, always with python -I):
  python -I scripts/prepare_photos.py sheet OUT.jpg SRC1 SRC2 ...   numbered contact sheet
  python -I scripts/prepare_photos.py web LONG_EDGE OUT_DIR PREFIX SRC1 SRC2 ...
        writes OUT_DIR/PREFIX-01.jpg, PREFIX-02.jpg, ... in the given order
  python -I scripts/prepare_photos.py press OUT.zip SRC1 SRC2 ...
        writes press photos (long edge 3000) plus CREDITS.txt into a zip
"""

from __future__ import annotations

import io
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

CREDITS = (
    "Mit Alles press photos\n"
    "\n"
    "Photos: Esra (Instagram @framedbyesra).\n"
    "Venues and organisers may use these photos to promote Mit Alles concerts.\n"
    "Please credit the photographer as 'Photo: Esra (@framedbyesra)'.\n"
    "\n"
    "Contact: mitallesband@gmail.com\n"
)


def _load_oriented(src: Path) -> Image.Image:
    with Image.open(src) as img:
        img = ImageOps.exif_transpose(img)
        icc = img.info.get("icc_profile")
        out = img.convert("RGB")
    if icc:
        out.info["icc_profile"] = icc
    return out


def prepare(src: Path, dst: Path, long_edge: int, quality: int = 85) -> None:
    img = _load_oriented(src)
    icc = img.info.get("icc_profile")
    scale = long_edge / max(img.size)
    if scale < 1:
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    kwargs = {"quality": quality, "optimize": True, "progressive": True}
    if icc:
        kwargs["icc_profile"] = icc
    img.save(dst, "JPEG", **kwargs)


def contact_sheet(paths: list[Path], out: Path, thumb: int = 220, cols: int = 6) -> None:
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * thumb, rows * thumb), "white")
    draw = ImageDraw.Draw(sheet)
    for i, p in enumerate(paths):
        img = _load_oriented(p)
        img.thumbnail((thumb, thumb))
        x, y = (i % cols) * thumb, (i // cols) * thumb
        sheet.paste(img, (x + (thumb - img.width) // 2, y + (thumb - img.height) // 2))
        draw.rectangle((x, y, x + 34, y + 18), fill="black")
        draw.text((x + 3, y + 3), str(i + 1), fill="yellow")
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out, "JPEG", quality=80)


def make_press_zip(photos: list[Path], credits: str, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as z:
        for p in photos:
            z.write(p, p.name)
        z.writestr("CREDITS.txt", credits)


def main(argv: list[str]) -> int:
    cmd, *rest = argv
    if cmd == "sheet":
        out, *srcs = rest
        contact_sheet([Path(s) for s in srcs], Path(out))
    elif cmd == "web":
        edge, out_dir, prefix, *srcs = rest
        for i, s in enumerate(srcs, start=1):
            prepare(Path(s), Path(out_dir) / f"{prefix}-{i:02d}.jpg", int(edge))
    elif cmd == "press":
        out, *srcs = rest
        tmp = Path(out).parent / "_press_tmp"
        files = []
        for i, s in enumerate(srcs, start=1):
            dst = tmp / f"mit-alles-{i:02d}.jpg"
            prepare(Path(s), dst, 3000, quality=90)
            files.append(dst)
        make_press_zip(files, CREDITS, Path(out))
        for f in files:
            f.unlink()
        tmp.rmdir()
    else:
        print(__doc__)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
