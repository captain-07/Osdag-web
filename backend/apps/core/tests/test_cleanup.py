"""
The daily cleanup removes CAD files and report folders older than 24 hours, and leaves
the ones a design run just wrote. The design task names its CAD files after the run, so
they stay valid until this cleanup removes them.
"""
import os
import tempfile
import time
from pathlib import Path

from django.test import SimpleTestCase, override_settings

from apps.core.tasks import clean_temporary_files

HOUR = 3600


class CleanupTest(SimpleTestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        self.cad_models = self.root / "cad_models"
        self.design_report = self.root / "design_report"
        self.cad_models.mkdir()
        self.design_report.mkdir()
        self.addCleanup(self._tmp.cleanup)

    def write(self, path: Path, age_hours: float) -> Path:
        path.write_bytes(b"x")
        old = time.time() - age_hours * HOUR
        os.utime(path, (old, old))
        return path

    def cleanup(self):
        with override_settings(FILE_STORAGE_ROOT=str(self.root)):
            clean_temporary_files.apply(kwargs={"max_age_hours": 24}).get()

    def test_expired_cad_files_are_deleted_and_new_ones_are_kept(self):
        old = self.write(self.cad_models / "old_Model.brep", 25)
        new = self.write(self.cad_models / "new_Model.brep", 1)

        self.cleanup()

        self.assertFalse(old.exists())
        self.assertTrue(new.exists())

    def test_expired_report_folders_are_deleted_and_new_ones_are_kept(self):
        old = self.design_report / "old"
        new = self.design_report / "new"
        old.mkdir()
        new.mkdir()
        (old / "report.pdf").write_bytes(b"x")
        (new / "report.pdf").write_bytes(b"x")
        for folder, age in ((old, 25), (new, 1)):
            stamp = time.time() - age * HOUR
            os.utime(folder, (stamp, stamp))

        self.cleanup()

        self.assertFalse(old.exists())
        self.assertTrue(new.exists())

    def test_a_file_just_under_the_age_limit_is_kept(self):
        fresh = self.write(self.cad_models / "fresh_Model.brep", 23.9)

        self.cleanup()

        self.assertTrue(fresh.exists())
