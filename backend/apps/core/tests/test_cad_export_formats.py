"""
On-demand CAD export returns a valid file for every format the UI offers.

The model is regenerated from the fixture inputs of each module, so these run the real
CAD generation (flexure members, where the adapters share one writer, plus fin plate).
When the request names the design run, the stored BREP is reused instead.
"""
import json
import os
import tempfile
import uuid
from pathlib import Path
from unittest import mock

from django.test import RequestFactory, SimpleTestCase

from apps.core.api.cad.cad_model_export import CADExport
from apps.core.tasks import run_design_calculation_task

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures" / "design_inputs"

# format -> bytes the file must start with
SIGNATURES = {
    "brep": b"DBRep_DrawableShape",
    "stl": None,  # binary or ascii; only checked for being non-trivial
    "step": b"ISO-10303-21",
    "iges": None,  # fixed-width records; checked below
    "ifc": b"ISO-10303-21",
}

MODULES = [
    ("Flexural Members - Cantilever", "flexure_member__on_cantilever", "defaults-customized"),
    ("Flexural Members - Simply Supported", "flexure_member__simply_supported_beam", "defaults-customized"),
    ("Fin Plate Connection", "shear_connection__fin_plate", "osi-fin1"),
]


class CadExportFormatsTest(SimpleTestCase):
    def export(self, module_id, directory, fixture, fmt):
        inputs = json.loads((FIXTURES_DIR / directory / f"{fixture}.json").read_text(encoding="utf-8"))["inputs"]
        request = RequestFactory().post(
            "/api/design/exportCad",
            data=json.dumps({"module_id": module_id, "input_values": inputs, "format": fmt}),
            content_type="application/json",
        )
        response = CADExport.as_view()(request)
        body = b"".join(response.streaming_content) if response.streaming else response.content
        return response, body

    def test_every_format_is_exported_for_each_module(self):
        for module_id, directory, fixture in MODULES:
            for fmt, signature in SIGNATURES.items():
                with self.subTest(module=directory, format=fmt):
                    response, body = self.export(module_id, directory, fixture, fmt)
                    self.assertEqual(response.status_code, 200, body[:200])
                    self.assertGreater(len(body), 100)
                    if signature:
                        self.assertIn(signature, body[:200])
                    if fmt == "iges":
                        # IGES records are 80 columns wide and the first one is flagged "S"
                        self.assertEqual(body[72:73], b"S")


class CadExportReuseTest(SimpleTestCase):
    """A named design run already wrote the geometry; exporting must convert it, not recalculate."""

    def setUp(self):
        self._cwd = os.getcwd()
        self.backend_root = Path(__file__).resolve().parents[3]
        os.chdir(self.backend_root)
        self.addCleanup(os.chdir, self._cwd)
        self.inputs = json.loads(
            (FIXTURES_DIR / "shear_connection__fin_plate" / "osi-fin1.json").read_text(encoding="utf-8")
        )["inputs"]

    def design(self):
        return run_design_calculation_task.apply(
            kwargs={
                "module_name": "shear-connection",
                "submodule_slug": "fin-plate",
                "inputs": self.inputs,
            },
            task_id=str(uuid.uuid4()),
        ).get()

    def export(self, request_id, fmt, section="Model"):
        request = RequestFactory().post(
            "/api/design/exportCad",
            data=json.dumps({
                "module_id": "Fin Plate Connection",
                "input_values": self.inputs,
                "format": fmt,
                "section": section,
                "request_id": request_id,
            }),
            content_type="application/json",
        )
        response = CADExport.as_view()(request)
        body = b"".join(response.streaming_content) if response.streaming else response.content
        return response, body

    def test_step_is_converted_from_the_stored_brep_without_building_the_design_again(self):
        result = self.design()
        self.assertEqual(set(result["files"]), {"Model", "Beam", "Column", "Plate", "Bolt", "Weld"})

        with mock.patch(
            "apps.core.module_finder.ModuleApiAdapter.create_cad_model",
            side_effect=AssertionError("the design was recalculated for the export"),
        ):
            response, body = self.export(result["request_id"], "step")

        self.assertEqual(response.status_code, 200, body[:200])
        self.assertIn(b"ISO-10303-21", body[:200])
        self.assertIn(f'{result["request_id"]}_Model.step', response["Content-Disposition"])

    def test_the_stored_brep_is_kept_for_later_exports(self):
        result = self.design()
        stored = self.backend_root / "file_storage" / "cad_models" / f'{result["request_id"]}_Model.brep'
        self.assertTrue(stored.is_file())

        response, _ = self.export(result["request_id"], "brep")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(stored.is_file())

    def test_missing_stl_is_built_from_stored_brep_without_regenerating_cad(self):
        request_id = str(uuid.uuid4())
        with tempfile.TemporaryDirectory() as storage_root:
            brep = Path(storage_root) / f"{request_id}_Model.brep"
            brep.write_bytes(b"stored brep")
            module_api = mock.Mock()

            def write_stl(*args):
                Path(args[1]).write_bytes(b"stl from stored geometry")

            with mock.patch(
                "apps.core.api.cad.cad_model_export._storage_roots",
                return_value=[os.path.realpath(storage_root)],
            ), mock.patch(
                "apps.core.utils.report_image_generator.read_brep_file",
                return_value=object(),
            ), mock.patch(
                "apps.core.utils.mesh_export.write_stl",
                side_effect=write_stl,
            ):
                response = CADExport()._export(
                    module_api, "Fin Plate Connection", {}, "Model", "stl", request_id,
                )

            body = b"".join(response.streaming_content)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(body, b"stl from stored geometry")
        module_api.create_cad_model.assert_not_called()

    def test_failed_conversion_from_stored_brep_does_not_regenerate_cad(self):
        request_id = str(uuid.uuid4())
        with tempfile.TemporaryDirectory() as storage_root:
            brep = Path(storage_root) / f"{request_id}_Model.brep"
            brep.write_bytes(b"stored brep")
            module_api = mock.Mock()

            with mock.patch(
                "apps.core.api.cad.cad_model_export._storage_roots",
                return_value=[os.path.realpath(storage_root)],
            ), mock.patch(
                "apps.core.utils.report_image_generator.read_brep_file",
                side_effect=ValueError("invalid stored BREP"),
            ):
                response = CADExport()._export(
                    module_api, "Fin Plate Connection", {}, "Model", "step", request_id,
                )

        self.assertEqual(response.status_code, 500)
        module_api.create_cad_model.assert_not_called()
