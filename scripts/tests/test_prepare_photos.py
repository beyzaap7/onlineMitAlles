import importlib.util
import shutil
import tempfile
import unittest
import zipfile
from pathlib import Path

from PIL import Image

spec = importlib.util.spec_from_file_location("prepare_photos", Path(__file__).resolve().parents[1] / "prepare_photos.py")
pp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pp)


def make_jpeg(path: Path, size, orientation=None, artist=None):
    img = Image.new("RGB", size, (200, 40, 30))
    exif = Image.Exif()
    if orientation:
        exif[0x0112] = orientation
    if artist:
        exif[0x013B] = artist
    img.save(path, "JPEG", exif=exif.tobytes())


class PreparePhotosTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def test_rotates_resizes_and_strips_exif(self):
        src, dst = self.dir / "in.jpg", self.dir / "out.jpg"
        make_jpeg(src, (4000, 3000), orientation=6, artist="Someone")
        pp.prepare(src, dst, long_edge=2400)
        with Image.open(dst) as out:
            self.assertEqual(out.size, (1800, 2400))
            self.assertEqual(len(out.getexif()), 0)
            self.assertNotIn("exif", out.info)

    def test_does_not_upscale(self):
        src, dst = self.dir / "in.jpg", self.dir / "out.jpg"
        make_jpeg(src, (800, 600))
        pp.prepare(src, dst, long_edge=2400)
        with Image.open(dst) as out:
            self.assertEqual(out.size, (800, 600))

    def test_press_zip_contains_photos_and_credits(self):
        a = self.dir / "a.jpg"
        make_jpeg(a, (100, 80))
        out = self.dir / "press.zip"
        pp.make_press_zip([a], pp.CREDITS, out)
        with zipfile.ZipFile(out) as z:
            self.assertIn("a.jpg", z.namelist())
            credits = z.read("CREDITS.txt").decode("utf-8")
        self.assertIn("Esra", credits)
        self.assertIn("@framedbyesra", credits)

    def test_contact_sheet_is_written(self):
        a = self.dir / "a.jpg"
        make_jpeg(a, (300, 200))
        out = self.dir / "sheet.jpg"
        pp.contact_sheet([a, a, a], out, thumb=100, cols=2)
        with Image.open(out) as s:
            self.assertEqual(s.size[0], 200)


if __name__ == "__main__":
    unittest.main()
