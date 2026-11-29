# Chapter 4: Project Lifecycle & CRUD Operations

Osdag-Web maintains relational project history for authenticated users. Projects store design inputs and metadata; reopening a project reruns design from its inputs to produce current results.
<<<<<<< HEAD

```mermaid
sequenceDiagram
    participant UI as Engineering module
    participant API as Django project/design APIs
    participant DB as Project table
    participant CEL as Celery design task

    UI->>API: submit core-keyed inputs + project_id
    API->>DB: verified owner: save inputs_json
    API->>CEL: enqueue run_design_calculation_task
    CEL-->>UI: outputs, logs, status and CAD
    UI->>API: reopen project
    API->>DB: load inputs_json
    DB-->>UI: core-keyed design dictionary
    UI->>CEL: automatically submit Design once
```
=======
>>>>>>> 8ce57ffc2 (refactor: remove legacy OsiFile and saved outputs)

```mermaid
sequenceDiagram
    participant UI as Engineering module
    participant API as Django project/design APIs
    participant DB as Project table
    participant CEL as Celery design task

    UI->>API: submit core-keyed inputs + project_id
    API->>DB: verified owner: save inputs_json
    API->>CEL: enqueue run_design_calculation_task
    CEL-->>UI: outputs, logs, status and CAD
    UI->>API: reopen project
    API->>DB: load inputs_json
    DB-->>UI: core-keyed design dictionary
    UI->>CEL: automatically submit Design once
```

---

## 4.1 Project Model & Data Structure

The relational state of a user project is managed in the `Project` model in [models.py](../backend/apps/core/models.py). 

### The `inputs_json` Schema
`inputs_json` holds the **design dictionary**: one flat `{ core key: value }` object with the same content as the module's desktop `.osi` file (chapter 5) and the core keys the design request carries (`Bolt.Diameter`, `Material`, `Detailing.Gap`, `Module`, ...). It has no `{dock, pref}` split, no `Pref.` prefix and no web field names. It contains the module's inputs (with "All" lists written out in full) and the Additional Inputs carried by the request. Project creation and `.osi` export build that dictionary with `toDesignDictionary` ([osiSave.js](../frontend/src/modules/shared/utils/osiSave.js)); a design run sends `buildSubmissionParams(inputs, ...)` directly and the backend saves that payload as `inputs_json`. The frontend reads the dictionary back with `fromDesignDictionary` through `loadStateFromOsi`. The `module` and `submodule` columns hold the parent module and the module id; the dictionary also carries the module name under `Module`.

<<<<<<< HEAD
<<<<<<< HEAD
Projects saved before this shape (form state keyed by web field names) are cleared by migration `0018_clear_field_state_project_inputs`: their `inputs_json` becomes null. Migration `0019_remove_osi_file_and_saved_outputs` dropped the old `OsiFile` table and the `Project.outputs_json` field; projects now store inputs only. The GDPR export (`export_data_api.py`) writes `inputs_json` as stored and does not depend on its shape.
=======
Projects saved before this shape (form state keyed by web field names) are cleared by migration `0018_clear_field_state_project_inputs`: their `inputs_json` becomes null. The GDPR export (`export_data_api.py`) writes `inputs_json` as stored and does not depend on its shape.
>>>>>>> 8ce57ffc2 (refactor: remove legacy OsiFile and saved outputs)
=======
Projects saved before this shape (form state keyed by web field names) are cleared by migration `0018_clear_field_state_project_inputs`: their `inputs_json` becomes null. Migration `0019_remove_osi_file_and_saved_outputs` dropped the old `OsiFile` table and the `Project.outputs_json` field; projects now store inputs only. The GDPR export (`export_data_api.py`) writes `inputs_json` as stored and does not depend on its shape.
>>>>>>> 312a04f09 (docs(osdag): update project design and CAD architecture)

---

## 4.2 CRUD REST Endpoints

Project management endpoints are implemented in [project_api.py](../backend/apps/core/api/projects/project_api.py).

### 1. List Projects (`GET /api/projects/`)
* **Endpoint:** `GET /api/projects/` or `GET /api/projects/?q={search_term}`
* **Permissions:** Authenticated users only. Guest users receive `HTTP 403 Forbidden`.
* **Behavior:** Returns recent projects owned by the requesting user, ordered by `-updated_at`. If search query `q` is present, filters projects by name, module, or submodule.
* **Sample Response:**
  ```json
  {
    "success": true,
    "projects": [
      {
        "id": 12,
        "name": "Warehouse Column Joint",
        "module": "shear_connection",
        "submodule": "fin_plate",
        "created_at": "2026-06-13T10:33:00Z",
        "updated_at": "2026-06-13T10:34:15Z"
      }
    ]
  }
  ```

### 2. Create Project (`POST /api/projects/`)
* **Endpoint:** `POST /api/projects/`
* **Permissions:** Authenticated & Email-Verified users only.
<<<<<<< HEAD
<<<<<<< HEAD
* **Payload:** Contains `name`, `module`, `submodule` (or `module_id` as a fallback), and `inputs_json` (optional).
=======
* **Payload:** Contains `name`, `module`, `submodule`, and `inputs_json` (optional).
>>>>>>> 8ce57ffc2 (refactor: remove legacy OsiFile and saved outputs)
=======
* **Payload:** Contains `name`, `module`, `submodule` (or `module_id` as a fallback), and `inputs_json` (optional).
>>>>>>> 312a04f09 (docs(osdag): update project design and CAD architecture)
* **Behavior:** Verifies verification status, maps request user email to `user_email`, creates the database row, and returns the new `project_id`.

### 3. Retrieve Project Details (`GET /api/projects/<id>/`)
* **Endpoint:** `GET /api/projects/<id>/`
* **Permissions:** Authenticated Owner only.
<<<<<<< HEAD
<<<<<<< HEAD
* **Behavior:** Validates that the requesting user's email matches the project's `user_email`. Returns project metadata and `inputs_json`. The frontend applies the inputs, then immediately submits the unified design once; the fresh result supplies outputs, logs, status, CAD files and hover text.
=======
* **Behavior:** Validates that the requesting user's email matches the project's `user_email`. Returns full details including `inputs_json` and `outputs_json`. The frontend applies `inputs_json`, then immediately submits the unified design once; the fresh result supplies outputs, logs, status, CAD files and hover text. Stale `outputs_json` is not displayed.
>>>>>>> 71201c190 (feat: Implement auto-design functionality on .osi file load and enhance project input handling)
=======
* **Behavior:** Validates that the requesting user's email matches the project's `user_email`. Returns project metadata and `inputs_json`. The frontend applies the inputs, then immediately submits the unified design once; the fresh result supplies outputs, logs, status, CAD files and hover text.
>>>>>>> 8ce57ffc2 (refactor: remove legacy OsiFile and saved outputs)

### 4. Update / Save Project (`PUT /api/projects/<id>/`)
* **Endpoint:** `PUT /api/projects/<id>/`
* **Permissions:** Authenticated Owner & Email-Verified.
* **Behavior:** Updates project metadata and inputs.

### 5. Delete Project (`DELETE /api/projects/<id>/`)
* **Endpoint:** `DELETE /api/projects/<id>/`
* **Permissions:** Authenticated Owner.
* **Behavior:** Deletes the project record from the database.

---

## 4.3 Save on Design Submission

The design request itself persists the project inputs; the browser no longer waits before saving:

1. **Input Submission:** `useDesignSubmission` reads the active project's id from the route and passes it as `project_id` on the design request, alongside the core-keyed `inputs` built by `buildSubmissionParams`.
2. **Backend Save:** `trigger_async_design` checks the id, then [module_helpers.py](../backend/apps/core/utils/module_helpers.py) calls `save_to_project(project_id, user_email, inputs)` **before** queueing the Celery task. The save writes only `inputs_json` and verifies ownership with `Project.objects.get(id=..., user_email=...)`.
3. **Failure Handling:** A malformed id is a 400, an unknown project or one owned by another user is a 404, and a signed-in user with no email is a 403 — none of these enqueue a design. Guests never save; their design requests simply omit `project_id`.
4. **No Client Timer:** There is no delayed `updateProject` PUT and no unmount flush. Browser navigation cannot lose inputs because the save happened when the design was submitted. `outputs_json` is no longer written by the design flow.

---

## 4.4 Architecture Assessment & Scopes of Improvement

### 1. Database Redundancy for Compatibility (Resolved)
* **The Problem:** The backend returns duplicate JSON attributes for sub-module identification:
  ```python
  'submodule': getattr(project, 'submodule', None),
  'module_id': getattr(project, 'submodule', None),
  ```
  This is a compatibility layer introduced because some historical frontend components expected `module_id` while newer components expected `submodule`. 
* **Resolution:** Removed the legacy `module_id` fields from backend serialization. Modified all frontend components (recent projects rendering, action buttons, search menus) to consistently read `submodule`. Consolidated all varied module key translations (like hyphenated or cased variants) under a single centralized helper function `normalizeModuleKey` in `modules.js`.

### 2. High DB Write Volume on Auto-save (Resolved)
* **The Problem:** Saving the entire JSON payload to the database on *every* successful calculation execution can result in massive database write volumes under heavy user activity.
* **Resolution:** The 5-second debounced frontend PUT and its unmount flush were removed. The backend now writes only the core-keyed `inputs_json` once, synchronously, as part of design submission (see section 4.3), and rejects invalid or unauthorized project ids before a task is queued.

### 3. Legacy & Unimplemented Database Schema Fields (Resolved)
* **Unused `Design` Model:** Removed the legacy `Design` table, model mappings in models and admin, and serializer definitions.
* **Unused `Project.osi_file_path` Column:** Deleted the `osi_file_path` field from the `Project` model and cleaned up all associated endpoints and serializer references.
* **Redundant output file mapping:** Removed `UserAccount.allInputValueFiles` (PostgreSQL `ArrayField`) from user models, cleaned authentication creation and sync logic, and completely removed the obsolete `ObtainInputFileView` endpoint along with its routing.

### 4. Project Creation Before Calculation Run (Resolved)
* **The Problem:** The user interface historically allowed users to click "Create Project" inside a module design page *before* running any calculations. This saved a project with valid inputs but `null` outputs.
* **Resolution:** Enforced a unified single flow: project creation is blocked (`Create Project` is disabled in the file dropdown menu, and warnings are thrown on keyboard shortcuts) if no calculations have run (i.e. `hasOutput` is false). Unused legacy project creation workflows (such as dashboard cards triggering modal confirmation) were removed, leaving calculation success as the sole gatekeeper for project registration.

