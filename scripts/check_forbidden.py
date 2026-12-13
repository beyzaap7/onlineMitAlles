"""Fails if a forbidden word appears anywhere in the repository, or if an image carries EXIF data.

The forbidden words live in the git-ignored file `.forbidden-words`, one per line
(lines starting with # are comments). The script never prints a matched word,
only where it was found, so its output is safe to share.

Exit codes: 0 clean, 1 findings, 2 words file missing or empty.

Usage: python -I scripts/check_forbidden.py [--repo PATH] [--words PATH]
"""

from __future__ import annotations

import argparse
import io
import re
import subprocess
import sys
import unicodedata
import zipfile
from pathlib import Path

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
TEXT_LIMIT = 5_000_000


def normalise(text: str) -> str:
    """Lowercase with Turkish dotted/dotless i folded to plain i, diacritics removed,
    and any run of non-alphanumerics collapsed to one space."""
    text = text.replace("İ", "i").replace("I", "i").replace("ı", "i")
    text = unicodedata.normalize("NFD", text.casefold())
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[^0-9a-z]+", " ", text).strip()


def load_words(path: Path) -> list[str]:
    if not path.is_file():
        return []
    words = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            n = normalise(line)
            if n:
                words.append(n)
    return words


def contains(text: str, words: list[str]) -> bool:
    n = f" {normalise(text)} "
    return any(f" {w} " in n for w in words)


def has_exif(data: bytes) -> bool:
    try:
        from PIL import Image

        with Image.open(io.BytesIO(data)) as img:
            if len(img.getexif()) > 0:
                return True
            info = img.info
            return bool(info.get("exif") or info.get("XML:com.adobe.xmp") or info.get("xmp"))
    except Exception:
        return False


def scan_text(location: str, text: str, words: list[str], findings: list) -> None:
    for i, line in enumerate(text.splitlines(), start=1):
        if contains(line, words):
            findings.append((f"{location}:{i}", "text"))


def scan_bytes(location: str, name: str, data: bytes, words: list[str], findings: list, kind_prefix="") -> None:
    ext = Path(name).suffix.lower()
    kind = (lambda k: f"{kind_prefix}{k}") if kind_prefix else (lambda k: k)
    if contains(name, words):
        findings.append((location, kind("filename")))
    if ext in IMAGE_EXTS:
        if has_exif(data):
            findings.append((location, kind("exif")))
        if contains(data.decode("latin-1"), words):
            findings.append((location, kind("image-bytes")))
        return
    if ext == ".zip" and not kind_prefix:
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                for member in z.namelist():
                    scan_bytes(f"{location}!{member}", member, z.read(member), words, findings, "zip-")
        except zipfile.BadZipFile:
            findings.append((location, "zip-unreadable"))
        return
    if len(data) > TEXT_LIMIT or b"\0" in data[:8000]:
        return
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        return
    before = len(findings)
    scan_text(location, text, words, findings)
    if kind_prefix:
        for j in range(before, len(findings)):
            findings[j] = (findings[j][0], kind("text"))


def mask(location: str, words: list[str]) -> str:
    """Hides every path part that itself contains a forbidden word."""
    parts = re.split(r"([/!])", location)
    return "".join("<hidden>" if p not in "/!" and contains(p, words) else p for p in parts)


def git_out(repo: Path, *args: str) -> str:
    r = subprocess.run(["git", *args], cwd=repo, capture_output=True, check=True)
    return r.stdout.decode("utf-8", errors="replace")


def scan_repo(repo: Path, words: list[str]) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = []
    files = git_out(repo, "-c", "core.quotepath=off", "ls-files", "--cached", "--others", "--exclude-standard", "-z")
    for rel in sorted(set(f for f in files.split("\0") if f)):
        path = repo / rel
        if not path.is_file():
            continue
        scan_bytes(rel, rel, path.read_bytes(), words, findings)
    has_commits = subprocess.run(["git", "rev-parse", "--verify", "HEAD"], cwd=repo, capture_output=True).returncode == 0
    if has_commits:
        log = git_out(repo, "log", "--format=%h%x00%B%x01")
        for entry in log.split("\x01"):
            entry = entry.strip()
            if not entry:
                continue
            sha, _, body = entry.partition("\0")
            if contains(body, words):
                findings.append((f"commit {sha}", "commit"))
    return findings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--words", type=Path, default=None)
    args = parser.parse_args(argv)
    words_path = args.words or args.repo / ".forbidden-words"
    words = load_words(words_path)
    if not words:
        print(f"No forbidden words loaded from {words_path}. Create it (git-ignored) before pushing.")
        return 2
    findings = scan_repo(args.repo, words)
    for location, kind in findings:
        print(f"FOUND [{kind}] {mask(location, words)}")
    if findings:
        print(f"{len(findings)} finding(s). Fix them before pushing.")
        return 1
    print("Forbidden-word and EXIF check: clean.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
