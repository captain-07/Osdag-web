# AGENTS.md — Osdag-Web

## Read first
- `CONTRIBUTING.md` has the authoritative check commands, branch/PR rules, key-constant rules and doc-update expectations; `.github/workflows/ci.yml` is the executable version of those checks.
- `documentation/INDEX.md` is the architecture entry point. `claude/` and `REVIEW_PLAN.md` are historical review notes; several findings there are stale. Verify against code before acting on them.
- The default branch is `25april`: branch from it and target PRs at it. Use imperative commit subjects under ~72 characters.

## Boundaries and wiring
- `osdag_core/` at the repository root is the engineering engine, not web code. `backend/config/settings.py` inserts the repo root into `sys.path` so `osdag_core` imports work; standalone scripts outside Django need `PYTHONPATH=<repo-root>`. Ruff is scoped to `backend/` only. Do not edit `osdag_core` for web-layer changes.
- Backend setup needs `.env` copied from `.env.example` and `backend/firebase-service-account.json`; never commit either.
- One frontend registry (`frontend/src/modules/registry.js`) drives routes, menu, API slugs and module ids. A module id is the desktop module name (`KEY_DISP_*`), the same value stored in projects and `.osi` files.
- Purlin (`flexure-member/purlin`) is `hidden: true` in the registry: no route or menu entry, and it is excluded from the key guards and the E2E module sweep. Its absence there is intentional until the module is finished.
- Backend submodule registries auto-discover every folder under `submodules/`, but each ViewSet `design` action checks its own allowlist (the slugs its `options()` serves). A folder on disk is not necessarily a supported endpoint.
- Design and CAD happen in **one** Celery task (`apps/core/tasks.py`); there is no separate CAD-generation endpoint. The backend owns the CAD build list in `SECTION_MAPPINGS` (`cad_helpers.py`); `cadOptions` is the frontend viewer's button list only and is not sent on the request. The two lists differ on purpose: Bolt and Weld have no button, and `viewMappings.js` pulls them into the views. A part a view shows must therefore be in that module's build list unless its Model pass writes a parts manifest. Section names must match the receiving adapter's allowlist exactly; display names in `cadOptions` are bridged by `viewMappings.js`.
- CAD files are written to `file_storage/cad_models/` under the task's `request_id` and cleaned after 24 h. CAD export reuses those stored BREP files; do not reintroduce a second generation path.
- Design-input keys are constants from `osdag_core/Common.py`; web-only keys live in `backend/apps/core/web_keys.py`. After changing either, run `python scripts/gen_core_keys.py` from the repo root and commit `frontend/src/constants/generated/` changes — CI and `scripts/pre-push.sh` check that diff. Inline key strings are blocked by `test_no_inline_keys.py` and ESLint.

## Commands
- Fast pre-push gate: `scripts/pre-push.sh` (needs `frontend/node_modules`, `ruff`, and a Python with backend requirements; pass `PYTHON=/path/to/python` if that Python is not first on `PATH`). Use `--full` for the full backend suite and build; see CONTRIBUTING for flags.
- Frontend (Node >=22.22.0): `cd frontend && npm ci && npm run lint && npm test && npm run build`. Single test/file: `npm test -- --run src/test/<file>.test.js`. Snapshot tests (`payloadParity`, `osi*`) encode the exact request/`.osi` body: read the diff, then update intentional changes with `npm test -- -u` and commit the snapshot.
- Backend: use the `osdag-web` conda environment (Python 3.11 with pythonocc-core). From `backend`: `python -m pytest --ds=config.settings -q apps/core/tests/test_<name>.py`. On Linux/CI prefix with `xvfb-run`; locally set `QT_QPA_PLATFORM=offscreen`.
- Backend tests must run with `DEBUG=False` (the settings default). A local `.env` with `DEBUG=True` enables Silk middleware and makes them fail; override it when testing.
- Ruff blocking rules: `python -m ruff check backend --select E9,F63,F7,F82`. The full rule set (`ruff check backend`) is report-only; do not add new findings.

## Testing quirks
- E2E sweep (`cd e2e && npm ci && npm run e2e`) starts Django on 8030 and Vite on 5230, but expects a Postgres server already reachable on `localhost:5470` (it creates and migrates `osdag_e2e`; it does not start Postgres). Point `E2E_DB_*` at another server if needed. Playwright browsers are not installed by the project: set `E2E_CHROMIUM` or install Chromium. `E2E_PYTHON` is split on whitespace, so use a Python path without spaces.
- The E2E stack has no Celery worker: Design requests are accepted (202) but never finish, so `.osi` round-trip tests can time out with WebSocket 500s. Snapshots in `e2e/snapshots/` compare the full request body; regenerate with `E2E_UPDATE=1 npm run e2e` and review the diff.
- `e2e/lib/modules.mjs` parses `registry.js` with a LF-only regex. On a Windows CRLF checkout only `app.spec` is collected; temporarily normalize that file to LF for an E2E run, then restore it.
- A few frontend component tests time out under heavy parallel Vitest runs; rerun the single file in isolation before treating it as a regression.
- The full backend suite is slow (OCC-heavy). Iterate with targeted test files and use `scripts/pre-push.sh --full` before a PR. On this Windows environment `test_cad_export_formats.py::test_every_format_is_exported_for_each_module` hard-crashes native `ifcopenshell` during IFC export; verify that path on CI/Linux.
