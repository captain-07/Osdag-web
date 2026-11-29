"""The design request carries the frontend's `cadOptions` as `sections`.

These tests stay fast: the Celery task is mocked, so no design or geometry is built.
"""
from types import SimpleNamespace
from unittest.mock import patch

from django.test import SimpleTestCase

from apps.core.utils.module_helpers import trigger_async_design


class FakeService:
    input_model = None


def design_request(sections=None, include_sections=True):
    data = {"inputs": {}}
    if include_sections:
        data["sections"] = sections
    return SimpleNamespace(data=data, user=SimpleNamespace(is_authenticated=False))


class DesignRequestSectionsTests(SimpleTestCase):
    def test_sections_from_the_request_reach_the_design_task(self):
        with patch("apps.core.utils.module_helpers.run_design_calculation_task.delay") as delay:
            response = trigger_async_design(
                "shear-connection", "fin-plate", FakeService,
                design_request(["Model", "Beam", "Plate"]),
            )
        self.assertEqual(response.status_code, 202)
        self.assertEqual(delay.call_args.kwargs["sections"], ["Model", "Beam", "Plate"])

    def test_no_sections_field_falls_back_to_the_task_defaults(self):
        with patch("apps.core.utils.module_helpers.run_design_calculation_task.delay") as delay:
            response = trigger_async_design(
                "shear-connection", "fin-plate", FakeService,
                design_request(include_sections=False),
            )
        self.assertEqual(response.status_code, 202)
        self.assertIsNone(delay.call_args.kwargs["sections"])

    def test_malformed_sections_are_rejected_before_the_task_starts(self):
        for sections in (["Model", 7], "Model", [], ["Model"] * 33):
            with self.subTest(sections=sections):
                with patch("apps.core.utils.module_helpers.run_design_calculation_task.delay") as delay:
                    response = trigger_async_design(
                        "shear-connection", "fin-plate", FakeService, design_request(sections),
                    )
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.data["error"]["code"], "bad_request")
                delay.assert_not_called()
