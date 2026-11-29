"""A design submission persists the inputs to the signed-in owner's project.

The Celery task is mocked so these tests cover the request-time save and authorization,
not the design calculation. Guests must still get a design task and no database write.
"""
from types import SimpleNamespace
from unittest.mock import patch

from django.test import TestCase

from apps.core.models import Project
from apps.core.utils.module_helpers import trigger_async_design


class FakeService:
    input_model = None


INPUTS = {"Bolt.Diameter": ["20"], "Module": "Fin Plate Connection"}


def request_with(user_email=None, project_id=None, user_id=1, authenticated=True):
    user = SimpleNamespace(is_authenticated=authenticated, email=user_email, id=user_id)
    data = {"inputs": INPUTS}
    if project_id is not None:
        data["project_id"] = project_id
    return SimpleNamespace(data=data, user=user)


def submit(request):
    with patch("apps.core.utils.module_helpers.run_design_calculation_task.delay") as delay:
        response = trigger_async_design("shear-connection", "fin-plate", FakeService, request)
    return response, delay


def project(owner="owner@example.com", inputs=None):
    return Project.objects.create(
        name="p",
        module="connections",
        submodule="Fin Plate Connection",
        user_email=owner,
        inputs_json=inputs,
    )


class DesignProjectSaveTests(TestCase):
    def test_owner_submission_saves_the_core_keyed_inputs(self):
        saved = project(inputs={"Bolt.Diameter": ["12"]})
        response, delay = submit(request_with("owner@example.com", saved.id))

        self.assertEqual(response.status_code, 202)
        self.assertTrue(response.data["project_saved"])
        self.assertEqual(response.data["project_id"], saved.id)
        saved.refresh_from_db()
        self.assertEqual(saved.inputs_json, INPUTS)
        self.assertEqual(delay.call_args.kwargs["project_id"], saved.id)
        self.assertEqual(delay.call_args.kwargs["user_email"], "owner@example.com")

    def test_another_users_project_is_rejected_without_a_task_or_write(self):
        saved = project(owner="someone-else@example.com", inputs={"Bolt.Diameter": ["12"]})
        response, delay = submit(request_with("owner@example.com", saved.id))

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["error"]["code"], "not_found")
        saved.refresh_from_db()
        self.assertEqual(saved.inputs_json, {"Bolt.Diameter": ["12"]})
        delay.assert_not_called()

    def test_unknown_project_is_rejected(self):
        response, delay = submit(request_with("owner@example.com", 9999))
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["error"]["code"], "not_found")
        delay.assert_not_called()

    def test_malformed_project_id_is_a_bad_request(self):
        for bad_id in ("abc", "-1", 0, 1.5, True, ["1"]):
            with self.subTest(project_id=bad_id):
                response, delay = submit(request_with("owner@example.com", bad_id))
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.data["error"]["code"], "bad_request")
                delay.assert_not_called()

    def test_signed_in_user_without_an_email_cannot_save(self):
        response, delay = submit(request_with(None, 1, authenticated=True))
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["error"]["code"], "permission_denied")
        delay.assert_not_called()

    def test_guest_design_without_a_project_id_needs_no_save(self):
        response, delay = submit(request_with(None, authenticated=False))
        self.assertEqual(response.status_code, 202)
        self.assertNotIn("project_saved", response.data)
        self.assertIsNone(delay.call_args.kwargs["project_id"])

    def test_guest_cannot_write_a_project_they_name(self):
        saved = project(inputs={"Bolt.Diameter": ["12"]})
        response, delay = submit(request_with(None, saved.id, authenticated=False))

        self.assertEqual(response.status_code, 202)
        self.assertFalse(response.data["project_saved"])
        saved.refresh_from_db()
        self.assertEqual(saved.inputs_json, {"Bolt.Diameter": ["12"]})
        self.assertIsNone(delay.call_args.kwargs["project_id"])
