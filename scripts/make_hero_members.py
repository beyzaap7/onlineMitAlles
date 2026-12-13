"""Builds the five hero portraits (one per member) from the 21.11 photos.

Usage:
  python -I scripts/make_hero_members.py "C:/.../21.11 Fotoğraf"

Each photo is cropped to 3:4 around the member's face (no upscaling), then
brightness and saturation are pulled gently toward the group average so the
five panels sit together. Output has no EXIF.
"""

import sys
from pathlib import Path

from PIL import Image, ImageEnhance, ImageStat

sys.path.insert(0, str(Path(__file__).parent))
from prepare_photos import _load_oriented  # noqa: E402

OUT = Path("src/assets/photos/hero")
CROP_W, CROP_H = 2400, 3200
OUT_W, OUT_H = 1800, 2400

# (source file, face x, face y, zoom) in hero order. Face position is a fraction
# of the full frame; zoom > 1 crops tighter for members shot from further away, zoom < 1 keeps more of the frame
# (never below the 1800x2400 output, so nothing is upscaled).
PICKS = [
    ("DSC00519.JPG", 0.50, 0.27, 0.8),  # vocals (full-height frame, as first picked)
    ("DSC00708.JPG", 0.47, 0.27, 1.0),  # lead guitar
    ("DSC00555.JPG", 0.617, 0.34, 1.0),  # rhythm guitar
    ("DSC00748.JPG", 0.487, 0.31, 1.0),  # bass
    ("DSC00612.JPG", 0.58, 0.34, 1.15),  # drums
]


def crop(img: Image.Image, fx: float, fy: float, zoom: float) -> Image.Image:
    w, h = img.size
    cw, ch = max(OUT_W, int(CROP_W / zoom)), max(OUT_H, int(CROP_H / zoom))
    x0 = min(max(0, int(fx * w - cw / 2)), w - cw)
    y0 = min(max(0, int(fy * h - ch * 0.25)), h - ch)
    return img.crop((x0, y0, x0 + cw, y0 + ch))


def luma(img: Image.Image) -> float:
    return ImageStat.Stat(img.convert("L")).mean[0]


def sat(img: Image.Image) -> float:
    return ImageStat.Stat(img.convert("HSV")).mean[1]


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def main(src_dir: Path) -> None:
    crops, iccs = [], []
    for name, fx, fy, zoom in PICKS:
        img = _load_oriented(src_dir / name)
        iccs.append(img.info.get("icc_profile"))
        crops.append(crop(img, fx, fy, zoom))
    target_l = sum(map(luma, crops)) / len(crops)
    target_s = sum(map(sat, crops)) / len(crops)
    OUT.mkdir(parents=True, exist_ok=True)
    for i, (img, icc) in enumerate(zip(crops, iccs), start=1):
        img = ImageEnhance.Brightness(img).enhance(clamp((target_l / luma(img)) ** 0.6, 0.85, 1.25))
        img = ImageEnhance.Color(img).enhance(clamp((target_s / sat(img)) ** 0.5, 0.8, 1.1))
        img = img.resize((OUT_W, OUT_H), Image.LANCZOS)
        kwargs = {"quality": 88, "optimize": True, "progressive": True}
        if icc:
            kwargs["icc_profile"] = icc
        img.save(OUT / f"member-{i}.jpg", "JPEG", **kwargs)
        print(f"member-{i}.jpg  <- {PICKS[i - 1][0]}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
