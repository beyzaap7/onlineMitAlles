"""Builds the favicon set and the Open Graph image from the band's own logo and the hero photo.
The logo is only resized and placed, never redrawn.

Usage (repo root): python -I scripts/make_brand_images.py LOGO_BLACK_JPEG LOGO_WHITE_PNG
"""

import sys
from pathlib import Path

from PIL import Image, ImageOps

RED = (200, 40, 30)
PUBLIC = Path("public")
HERO = Path("src/assets/photos/hero/hero.jpg")


def favicons(logo_black: Path) -> None:
    with Image.open(logo_black) as img:
        square = ImageOps.fit(img.convert("RGB"), (min(img.size),) * 2)
    square.resize((512, 512), Image.LANCZOS).save(PUBLIC / "favicon.png", optimize=True)
    square.resize((180, 180), Image.LANCZOS).save(PUBLIC / "apple-touch-icon.png", optimize=True)
    square.save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])


def og_image(logo_white: Path) -> None:
    w, h, panel = 1200, 630, 400
    canvas = Image.new("RGB", (w, h), RED)
    with Image.open(HERO) as hero:
        photo = ImageOps.fit(hero.convert("RGB"), (w - panel, h), centering=(0.5, 0.55))
    canvas.paste(photo, (panel, 0))
    with Image.open(logo_white) as logo:
        logo = logo.convert("RGBA")
        logo.thumbnail((panel - 70, h - 120), Image.LANCZOS)
    canvas.paste(logo, ((panel - logo.width) // 2, (h - logo.height) // 2), logo)
    canvas.save(PUBLIC / "og.jpg", "JPEG", quality=86, optimize=True)


if __name__ == "__main__":
    favicons(Path(sys.argv[1]))
    og_image(Path(sys.argv[2]))
