import io
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

from PIL import Image

SCRIPT = Path(__file__).resolve().parents[1] / "check_forbidden.py"
WORD = "Zeytin Kasabasi"  # stand-in for the real forbidden name


def git(repo, *args):
    subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True)


def jpeg_bytes(exif_artist=None):
    img = Image.new("RGB", (8, 8), "red")
    buf = io.BytesIO()
    if exif_artist:
        exif = Image.Exif()
        exif[0x013B] = exif_artist  # Artist
        img.save(buf, "JPEG", exif=exif.tobytes())
    else:
        img.save(buf, "JPEG")
    return buf.getvalue()


class CheckForbiddenTest(unittest.TestCase):
    def setUp(self):
        self.repo = Path(tempfile.mkdtemp())
        git(self.repo, "init", "-q")
        git(self.repo, "config", "user.email", "t@example.com")
        git(self.repo, "config", "user.name", "t")
        (self.repo / "content").mkdir()
        (self.repo / "content" / "x.yaml").write_text("a: 1\nb: 2\nc: 3\n", encoding="utf-8")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "init")
        self.words = Path(tempfile.mkdtemp()) / "words"
        self.words.write_text(WORD + "\n", encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.repo, ignore_errors=True)
        shutil.rmtree(self.words.parent, ignore_errors=True)

    def run_check(self, words=None):
        return subprocess.run(
            [sys.executable, "-I", str(SCRIPT), "--repo", str(self.repo), "--words", str(words or self.words)],
            capture_output=True,
            text=True,
            encoding="utf-8",
        )

    def assertNoLeak(self, result):
        out = (result.stdout + result.stderr).lower()
        self.assertNotIn("zeytin", out)
        self.assertNotIn("kasabasi", out)

    def test_clean_repo_passes(self):
        r = self.run_check()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_word_in_text_file_is_found_with_line(self):
        (self.repo / "content" / "x.yaml").write_text("a: 1\nb: 2\nc: zeytin kasabasi\n", encoding="utf-8")
        r = self.run_check()
        self.assertEqual(r.returncode, 1)
        self.assertIn("content/x.yaml:3", r.stdout)
        self.assertNoLeak(r)

    def test_turkish_uppercase_and_dots_still_match(self):
        (self.repo / "content" / "y.txt").write_text("ZEYTİN.KASABASI\n", encoding="utf-8")
        r = self.run_check()
        self.assertEqual(r.returncode, 1)
        self.assertIn("content/y.txt:1", r.stdout)
        self.assertNoLeak(r)

    def test_word_in_file_name_is_found(self):
        (self.repo / "zeytin-kasabasi.txt").write_text("ok\n", encoding="utf-8")
        r = self.run_check()
        self.assertEqual(r.returncode, 1)
        self.assertIn("filename", r.stdout)
        self.assertNoLeak(r)

    def test_word_in_commit_message_is_found(self):
        git(self.repo, "commit", "-q", "--allow-empty", "-m", "about Zeytin Kasabasi")
        r = self.run_check()
        self.assertEqual(r.returncode, 1)
        self.assertIn("commit", r.stdout)
        self.assertNoLeak(r)

    def test_any_exif_in_jpeg_is_found(self):
        (self.repo / "photo.jpg").write_bytes(jpeg_bytes(exif_artist="Someone"))
        r = self.run_check()
        self.assertEqual(r.returncode, 1)
        self.assertIn("exif", r.stdout)

    def test_jpeg_without_exif_passes(self):
        (self.repo / "photo.jpg").write_bytes(jpeg_bytes())
        r = self.run_check()
        self.assertEqual(r.returncode, 0, r.stdout)

    def test_exif_inside_zip_is_found(self):
        with zipfile.ZipFile(self.repo / "press.zip", "w") as z:
            z.writestr("a.jpg", jpeg_bytes(exif_artist="Someone"))
            z.writestr("CREDITS.txt", "fine\n")
        r = self.run_check()
        self.assertEqual(r.returncode, 1)
        self.assertIn("zip", r.stdout)

    def test_word_inside_zip_text_is_found(self):
        with zipfile.ZipFile(self.repo / "press.zip", "w") as z:
            z.writestr("CREDITS.txt", "by Zeytin Kasabasi\n")
        r = self.run_check()
        self.assertEqual(r.returncode, 1)
        self.assertIn("zip", r.stdout)
        self.assertNoLeak(r)

    def test_missing_words_file_fails_closed(self):
        r = self.run_check(words=self.words.parent / "nope")
        self.assertEqual(r.returncode, 2)

    def test_empty_words_file_fails_closed(self):
        self.words.write_text("\n# comment\n", encoding="utf-8")
        r = self.run_check()
        self.assertEqual(r.returncode, 2)


if __name__ == "__main__":
    unittest.main()
