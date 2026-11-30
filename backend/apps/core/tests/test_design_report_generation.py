"""
The design report is built on demand and recalculates the design once.

The output dock itself never runs a design; opening the report is what asks for the
calculation, and the report then writes its LaTeX from that one solved module. These
tests use the fin plate fixture and keep image rendering out of the way.
"""

import json
import os
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase

from apps.core.api.design.report_customization_api import generate_initial_report_core
from apps.modules.shear_connection import registry as shear_connection_registry  # noqa: F401  (registers the module)
from osdag_core.design_type.connection.fin_plate_connection import FinPlateConnection

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures" / "design_inputs"
FIN_PLATE_INPUTS = json.loads(
    (FIXTURES_DIR / "shear_connection__fin_plate" / "osi-fin1.json").read_text(encoding="utf-8")
)["inputs"]

METADATA = {
    "ProfileSummary": {
        "CompanyName": "TestCo",
        "CompanyLogo": "",
        "Group/TeamName": "TestTeam",
        "Designer": "Tester",
    },
    "ProjectTitle": "Test Project",
    "Subtitle": "",
    "JobNumber": "1",
    "AdditionalComments": "No comments",
    "Client": "Test Client",
}


class CountingDesignCalculation:
    """Counts how many times the fin plate design is calculated from its inputs."""

    def __enter__(self):
        self.count = 0
        original = FinPlateConnection.set_input_values
        counter = self

        def counting_set_input_values(module, design_dictionary):
            counter.count += 1
            return original(module, design_dictionary)

        self._patch = patch.object(
            FinPlateConnection, "set_input_values", counting_set_input_values
        )
        self._patch.start()
        return self

    def __exit__(self, *exc):
        self._patch.stop()


class DesignReportGenerationTest(SimpleTestCase):
    def generate(self):
        return generate_initial_report_core(
            {
                "module_id": "Fin Plate Connection",
                "input_values": FIN_PLATE_INPUTS,
                "metadata": METADATA,
                "design_status": True,
                "logs": [],
            }
        )

    def test_report_is_generated_with_one_design_calculation(self):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            previous = os.getcwd()
            os.chdir(tmp)
            try:
                with (
                    CountingDesignCalculation() as counter,
                    patch(
                        "apps.core.utils.report_image_generator.generate_cad_images_for_report",
                        return_value={},
                    ),
                    patch("apps.core.api.design.design_report_pdf_view.time.sleep"),
                ):
                    payload, status_code = self.generate()
            finally:
                os.chdir(previous)

            self.assertEqual(status_code, 201, payload)
            self.assertTrue(payload["success"], payload)
            self.assertTrue(payload["sections"])
            self.assertEqual(counter.count, 1, "the report must calculate the design exactly once")

            report_id = payload["report_id"]
            tex_path = Path(tmp) / "file_storage" / "design_report" / report_id / f"{report_id}.tex"
            self.assertTrue(tex_path.is_file())
            self.assertGreater(tex_path.stat().st_size, 0)

    def test_report_uses_the_logs_carried_by_the_design_result(self):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            previous = os.getcwd()
            os.chdir(tmp)
            try:
                with (
                    patch(
                        "apps.core.utils.report_image_generator.generate_cad_images_for_report",
                        return_value={},
                    ),
                    patch("apps.core.api.design.design_report_pdf_view.time.sleep"),
                ):
                    payload, status_code = generate_initial_report_core(
                        {
                            "module_id": "Fin Plate Connection",
                            "input_values": FIN_PLATE_INPUTS,
                            "metadata": METADATA,
                            "design_status": True,
                            "logs": [
                                {
                                    "message": "Design is safe",
                                    "type": "info",
                                    "timestamp": "2026-11-30 10:00:00",
                                },
                            ],
                        }
                    )
            finally:
                os.chdir(previous)

            self.assertEqual(status_code, 201, payload)
            report_id = payload["report_id"]
            tex_path = Path(tmp) / "file_storage" / "design_report" / report_id / f"{report_id}.tex"
            tex = tex_path.read_text(encoding="utf-8")
            self.assertIn("Design is safe", tex)
