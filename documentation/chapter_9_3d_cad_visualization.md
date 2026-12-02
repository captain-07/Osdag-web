# Chapter 9: 3D CAD Scene Visualization System

Osdag-Web features an interactive 3D CAD scene renderer that allows developers and engineers to inspect calculated structural connections in real-time. The visualization system is built on **Three.js** and integrated with React using **React Three Fiber (R3F)** and **@react-three/drei**.

---

## 9.1 Three.js & React Three Fiber (R3F) Integration

```mermaid
sequenceDiagram
    participant UI as Design submission
    participant T as run_design_calculation_task
    participant S as solved Osdag module
    participant CAD as CAD helper / adapter
    participant WS as React Three Fiber viewer

    UI->>T: inputs
    T->>S: solve once
    alt safe design
        T->>CAD: build each requested section from S
        CAD-->>T: BREP/STL files, parts and hover data
        T-->>WS: final result plus base64 STL/parts
    else unsafe or failed
        T-->>WS: outputs/logs, empty CAD data
    end
```

The CAD visualization workspace is structured as a declarative Three.js canvas shell. The core renderer layout is declared in [CadScene.jsx](../frontend/src/modules/shared/components/cad/CadScene.jsx):

```mermaid
graph TD
    Canvas[R3F Canvas] --> SceneGroup[CadScene Group]
    Canvas --> Controls[OrbitControls]
    SceneGroup --> Lights[Ambient & Directional Lights]
    SceneGroup --> ViewCube[geo-mpy ViewCube]
    SceneGroup --> ModelGroup[Model Parent Group]
    ModelGroup --> SceneMgr[SceneManager]
```

### 1. Viewport & Lighting
* **Lighting Rig**: The scene uses an ambient light source (`ambientLight` with intensity `1.0`) combined with two directional lights (a key light at `[10, 10, 10]` with intensity `1.0` and a secondary fill light at `[-10, 10, -10]` with intensity `0.4`).
* **Camera Controls**: Navigational orbit interactions are handled via the `<OrbitControls>` wrapper. A `<ViewCube>` component is available, but the current scene disables its pan/rotate/zoom controls; axis snaps are driven by the `cad-camera-action` events below.

### 2. Camera Action Dispatcher
The camera responds to document-level `cad-camera-action` events to support programmatic controls (such as toolbars or sidebar shortcuts):
* **Zoom actions**: Programmatically dolly camera offsets via `controls.dollyIn()` and `controls.dollyOut()`.
* **Pan actions**: Shift the camera target and position coordinate vectors along local vertical or horizontal axes.
* **Rotation lock**: Toggle the `<OrbitControls>` `autoRotate` property.
* **Axis views**: Align camera position offsets directly to front, top, or side orientations relative to the focal target.

---

## 9.2 SceneManager Architecture

The rendering pipeline is orchestrated by [SceneManager.jsx](../frontend/src/modules/shared/components/cad/SceneManager.jsx), which serves as the loading and caching boundary for geometry models.

### 1. Base64 STL & Text OBJ File Parsing
The design task returns each built section as a base64 data URI of its binary STL file, falling back to BREP when no STL exists. These arrive in the design result (`files`, with `hover_dict`): the design task builds every section from the module it just solved, so no second request or second calculation is made for the model (see [Chapter 2, section 2.3](./chapter_2_backend_architecture.md)). Sections are written to `file_storage/cad_models/{task_id}_{section}.brep/.stl` and read back into the result by `generate_cad_models` in `apps/core/utils/cad_helpers.py`. 
* **STL Loading**: The `STLLoader` parses raw binary ArrayBuffers reconstituted from incoming base64 data:
  ```javascript
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const arrayBuffer = new Uint8Array(binary.length).map((_, i) => binary.charCodeAt(i)).buffer;
  const geometry = stlLoader.parse(arrayBuffer);
  const mesh = new THREE.Mesh(geometry);
  ```
* **OBJ Loading**: `OBJLoader.parse` can still process text OBJ data containing vertex (`v `) and face (`f `) lines, but the current design result does not produce OBJ sections; OBJ is only a download format served from stored files.

### 2. Geometry Lifecycle & Memory Disposal
To prevent GPU memory leaks when changing connection parameters or swapping active modules, `SceneManager` registers a cleanup hook. On unmount or model refresh:
* All compiled geometries are stored in an array of disposables.
* The cleanup routine traverses the geometry maps and explicitly calls `.dispose()` on all geometries and materials.
* The local model state is set to `null` to prompt garbage collection.

---

## 9.3 Part Customization & Mapping

Structural components (Beams, Columns, Plates, Bolts, Welds) must be mapped to distinct styles, render priorities, and active-view filters.

### 1. Style & Colors Configuration
Component visual profiles are defined in [partConfig.js](../frontend/src/modules/shared/components/cad/config/partConfig.js):
* **Default Color Palettes**: Maps string keys directly to hexadecimal strings (e.g. `Beam: "#C8C89E"`, `Column: "#909078"`, `Bolt: "#8B4513"`, `Weld: "#ff0000"`).
* **State Resolvers**: The `getPartColor` function resolves naming variations, ensuring that lowercased keys, capitalized names, and specific welded suffixes (such as `weld_left` or `weld_right`) map to their parent material colors.

### 2. Rendering Order & Transparency Layers
To avoid visual depth issues when rendering transparent plates or intersecting components, Osdag-Web divides the render stack into distinct categories:

| Layer Category | Render Order Value | Associated Components |
| :--- | :---: | :--- |
| **`STRUCTURAL`** | `0` (First) | Columns, Beams, Members |
| **`CONNECTOR`** | `1` (Middle) | Plates, Cleat Angles, Seated Angles, End Plates |
| **`FASTENER`** | `2` (Last/On Top) | Bolts, Welds, Anchors |

### 3. Active-View Part Filtering
The scene filters which parts display using `createViewMapper` declared in [viewMappings.js](../frontend/src/modules/shared/components/cad/config/viewMappings.js). When a specific viewport option is selected (e.g., "Plate"), the system queries the active configuration array and hides other component groups.

---

## 9.4 Module-Specific CAD Option Specifications

Each engineering module registers its CAD view buttons in `cadOptions` in the module config. That array only drives the viewer's checkboxes; it is not sent on the design request. The backend owns the build list in `SECTION_MAPPINGS` ([cad_helpers.py](../backend/apps/core/utils/cad_helpers.py)), and every name there must be one the module's adapter accepts and can build. The two lists differ on purpose: `Bolt` and `Weld` have no button, and the views pull them in through `viewMappings.js`. The shear adapters write no parts manifest, so their build lists name `Bolt` and `Weld` too; the viewer skips the merged `Model` mesh whenever named parts exist, and a part that was not built never reaches it. The moment, tension, simple-connection and strut adapters deliver those loose parts through the `Model` parts manifest, so their build lists stay at the structural parts. `cadOptions` uses display names (`CleatAngle`, `EndPlate` in older configs), while `viewMappings.js` bridges them to the backend names (`cleatAngle`, `Connector`). `cadSectionContract.test.js` checks that every part a module's views map to is in its build list or comes from the manifest.

| Module Category | Engineering Module | CAD Option Selection List (`cadOptions`) |
| :--- | :--- | :--- |
| **Shear Connections** | Fin Plate | `["Model", "Beam", "Column", "Plate"]` |
| | End Plate | `["Model", "Beam", "Column", "Plate"]` |
| | Cleat Angle | `["Model", "Beam", "Column", "CleatAngle"]` |
| | Seated Angle | `["Model", "Beam", "Column", "SeatedAngle"]` |
| **Moment Connections** | Beam-to-Column End Plate | `["Model", "Beam", "Column", "Connector"]` |
| | Beam-to-Beam End Plate | `["Model", "Beam", "Connector"]` |
| | Column-to-Column End Plate | `["Model", "Column", "Connector"]` |
| | Column Cover Plate (Bolted) | `["Model", "Column", "CoverPlate"]` |
| | Column Cover Plate (Welded) | `["Model", "Column", "CoverPlate"]` |
| | Beam Cover Plate (Bolted) | `["Model", "Beam", "CoverPlate"]` |
| | Beam Cover Plate (Welded) | `["Model", "Beam", "CoverPlate"]` |
| **Simple Connections** | Lap Joint (Bolted) | `["Model", "Plate 1", "Plate 2", "Bolts"]` |
| | Lap Joint (Welded) | `["Model", "Plate 1", "Plate 2", "Welds"]` |
| | Butt Joint (Bolted) | `["Model", "Plate 1", "Plate 2", "Cover Plate", "Bolts"]` |
| | Butt Joint (Welded) | `["Model", "Plate 1", "Plate 2", "Cover Plate", "Welds"]` |
| **Tension Members** | Bolted to End Connection | `["Model", "Member", "Plate"]` |
| | Welded to End Connection | `["Model", "Member", "Plate"]` |
| **Compression Members**| Struts (Bolted) | `["Model", "Member", "Plate"]` |
| | Struts (Welded) | `["Model", "Member", "Plate"]` |
| | Axially Loaded Column | `["Model"]` |
| **Flexural Members** | Simply Supported Beam | `["Model"]` |
| | Cantilever Beam | `["Model"]` |
| | Purlin (hidden in the registry) | `["Model"]` |
| | Plate Girder | `["Model", "Web", "Top Flange", "Bottom Flange", "Stiffeners"]` |
| **Base Plate** | Base Plate Connection | `["Model", "Column", "Plate", "Welds", "Bolts", "Concrete", "Grout"]` |

---

## 9.5 SmartPart & Performance Optimization

Rendering highly detailed structural assemblies with hundreds of bolt threads or weld edges can cause performance degradation. [SmartPart.jsx](../frontend/src/modules/shared/components/cad/SmartPart.jsx) implements key optimization patterns to maintain 60 FPS:

### 1. Geometry Memoization for Edges
Creating a `THREE.EdgesGeometry` is a computationally expensive operation that computes adjacent vertex angles.
* **Optimization**: The edge geometries are cached using a `useMemo` block keyed to the mesh's core `geometry`. Edges are computed only once per loaded model rather than on every frame:
  ```javascript
  const edgesVisuals = useMemo(() => {
    if (!showEdges || !geometry) return null;
    const edgeGeo = new THREE.EdgesGeometry(geometry, 15); // Threshold 15 degrees
    const edgeMat = new THREE.LineBasicMaterial({ color: "black" });
    return { geometry: edgeGeo, material: edgeMat };
  }, [geometry, showEdges]);
  ```

### 2. Separation of Raycast Events
State-modifying events (hover updates) are split to bypass React's virtual DOM reconciliation loop:
* **Hover State Triggers (`onPointerOver`/`onPointerOut`)**: Update cursors and highlight states. Since these fire only once per hover entry/exit, state change overhead is kept minimal.
* **Coordinate Pointer Tracking (`onPointerMove`)**: Continuously monitors the cursor's coordinates to position the hover tooltip. Because pointer coordinate updates do *not* require updates to R3F node geometries, this tracking is decoupled from React's state triggers to prevent unnecessary rendering passes.

### 3. Material Memoization
The `meshPhongMaterial` is memoized from its colour, hover flags and `materialProps`; it is recreated only when one of those dependencies changes, not on every scene render.

---

## 9.6 3D Component Hover & Tooltips

When a pointer hovers over a component part, the system translates the raycasted mesh metadata to resolve details from the backend's `hover_dict` schema.

```mermaid
graph TD
    MeshName[Read mesh.name] --> ExactLookup[Exact / lowercase / capitalised / singular-plural lookup]
    ExactLookup --> AliasResolution[If unresolved, apply PART_ALIASES]
    AliasResolution --> ResolvedLabel[resolvedLabel memo in SmartPart]
    ResolvedLabel --> HoverEvent[onPointerMove forwards the label]
    HoverEvent --> KeyLookup[Lookup hoverDict: label]
    KeyLookup --> DisplayTooltip[Trigger onHover: display dimensions]
```

### 1. Semantic Part Name Aliasing
The backend computational engine outputs geometric mesh parts with names that differ from structural output naming conventions. To bridge this gap, `SmartPart` maps mesh names to their dictionary equivalents via `PART_ALIASES`:
* **`connector`**: Maps to `Bolt` or `Weld` (if fastener keys are present in the dictionary) or defaults to `Plate`.
* **`endplate`**: Maps to `Plate`.
* **`model`**: Resolves to `Column` or `Member` depending on connection profiles.
* **`cleatangle` / `seatedangle`**: Maps to `Cleat Angle` / `Seated Angle`.

### 2. Key Variations Fallback Loop
To ensure tooltips resolve successfully, the mapping logic attempts matches in a sequential loop:
1. Matches the exact name key (e.g. `CoverPlate`).
2. Checks lowercase equivalent keys (e.g. `coverplate`).
3. Checks capitalized string versions (e.g. `Coverplate`).
4. Attempts singular/plural variations (e.g. resolving `Bolts` to `Bolt` or vice-versa).
5. Resolves semantic translations using configured `PART_ALIASES`.

---

## 9.7 Observations & Areas of Improvement

During the architectural review of the 3D rendering pipeline, the following items were identified and resolved:

### 1. WebGL Context Loss Recovery (Resolved)
* **The Problem:** The React Three Fiber canvas context did not register listeners for `webglcontextlost` events. If a user's system ran out of GPU memory or woke up from system sleep, the 3D canvas would crash and show a black frame.
* **The Risk:** Once crashed, the renderer would remain broken until the user manually refreshed the entire webpage, potentially losing current form inputs or calculated logs.
* **Resolution:** Added a native `webglcontextlost` event listener in the `onCreated` callback of the R3F `<Canvas>` in [CadViewer.jsx](../frontend/src/modules/shared/components/CadViewer.jsx). When triggered, it calls `event.preventDefault()` to allow context recovery and increments a state-driven key `canvasKey` on the Canvas component to force-re-mount a clean WebGLRenderer instance automatically.

### 2. Pointer Event Race Hazards (Resolved)
* **The Problem:** In `SceneManager.jsx`, the hover exit function `handlePartHoverEnd` was checked using a simple state variable match: `if (hoveredMeshId === meshId)`.
* **The Risk:** If a user moved their mouse rapidly across multiple components, pointer-out events could be processed out of order or fire with stale closures. This caused the hovered state to become locked on a specific part even after the mouse had moved away.
* **Resolution:** Implemented the "latest ref" pattern by tracking the current hover mesh ID inside a `hoveredMeshIdRef` in [SceneManager.jsx](../frontend/src/modules/shared/components/cad/SceneManager.jsx). `handlePartHover` and `handlePartHoverEnd` now read and write to this ref synchronously. Since the callback only reads from the ref, it does not suffer from stale React state closures during rapid pointer actions.

---

## 9.8 CAD Model Exporting & Multiple Formats

Osdag-Web provides CAD export features enabling engineers to download calculated connection geometries in various formats for integration into professional CAD/BIM tools.

### 1. Supported Export Formats
The system supports exporting 3D models in five industry-standard formats:
* **BREP (Boundary Representation)**: The raw native geometry model representing solid boundary edges and surfaces.
* **STL (Stereolithography)**: Triangulated surface mesh representation of the model, widely used for 3D printing and rapid prototyping.
* **STEP (Standard for the Exchange of Product Model Data)**: Universal ISO-standard exchange format supported by mainstream mechanical CAD suites (e.g. AutoCAD, SolidWorks, Fusion 360).
* **IGS/IGES (Initial Graphics Exchange Specification)**: Neutral vector-based file format for exchanging 3D CAD models.
* **IFC (Industry Foundation Classes)**: Platform-neutral open file format specification for Building Information Modeling (BIM) workflows.

### 2. Export Architecture: Client-Side Cache vs. Backend Generation
To optimize speed and bandwidth, the frontend splits the download logic into two routes:
1. **Client-Side Cached Download**:
   If the full-model representation in the requested format (such as BREP or STL) has already been fetched and cached in client-side memory (`cadModelPaths`) during the initial design calculation run, the system immediately downloads it from browser memory without sending a new network request to the backend. This is orchestrated by `downloadCachedModelByFormat`.
2. **On-Demand Backend Export**:
   If the requested format (like STEP, IGS, or IFC) is not present in client-side memory, the system uses the Django API service endpoint (`exportCADModel()`). It sends the active form inputs and the design run's `request_id`. When the run's stored BREP is still available, the backend serves that file or converts it to the requested format without rebuilding the design geometry. If the run's file is unavailable, the endpoint falls back to generating the export from the inputs. This is orchestrated by `downloadExportCadResponse`.

### 3. Exporter Utility Functions (`cadExport.js`)
The visualization utilities file [cadExport.js](../frontend/src/modules/shared/utils/cadExport.js) contains the following core modular exporting functions:

* **`decodeBase64ToBlob(base64Data)`**:
  Extracts the raw base64 string (ignoring any data URI scheme prefix like `data:application/octet-stream;base64,`), decodes it using window-native `atob`, converts it into a `Uint8Array`, and packages it as an octet-stream `Blob`.
* **`downloadCachedModelByFormat({ cadModelPaths, format, moduleId, message })`**:
  Attempts to resolve and decode the pre-calculated model geometry from `cadModelPaths` for the requested format (e.g., `BREP` or `STL`). If found, it triggers a direct browser download.
* **`downloadExportCadResponse({ blob, disposition, fallbackFilename })`**:
  Accepts a raw binary blob returned from a backend API call, parses the `Content-Disposition` header if available to preserve the server-provided filename, and prompts a file download.
* **`downloadCadSectionsAsStl(cadModelPaths, message)`**:
  Downloads individual structural component meshes (e.g., Column mesh, Beam mesh, Plate mesh) stored in the browser as individual separate `.stl` files sequentially, incorporating a brief delay to avoid browser queue blockages.



### 4. Stored-File Download (`POST /api/design/downloadCad/`)
This endpoint serves a CAD file a design run already wrote to `file_storage/cad_models/`. The body carries `format` (`obj`, `brep`, `step` or `iges`), `section` and `request_id`. The request id must be a UUID (the id the backend issued for the run) and the section a plain name of letters, digits, `_` and `-` (at most 64 characters); anything else is rejected with `invalid_request_id` or `invalid_section`. The resolved file path must lie inside the storage folder, otherwise the response is `file_not_found`. The web client does not call this endpoint today; its downloads come from the browser cache or from `exportCad`.

### 5. On-Demand Export Checks (`POST /api/design/exportCad`)
The export endpoint is a DRF view open to guests, so it uses the project's default anonymous and per-user throttles (a request over the limit gets `429 throttled`). Before any CAD is built it checks, in this order: the body is a JSON object; `module_id` is a known module (`unknown_module`); `format` is one of `step`, `iges`, `brep`, `stl`, `ifc` (`invalid_format`); `section` is a plain name (`invalid_section`; the module's adapter also rejects sections it cannot build); `input_values` is an object that passes the module's own `validate_input`, the same check the design endpoint runs (`missing_key`, `invalid_type`, `out_of_range`); and every material grade is known. A valid `request_id` selects the exact BREP written by that design run: existing BREP/STL files are served directly and other formats are converted from the BREP. Conversion failures return an error rather than silently rebuilding the CAD. If there is no matching stored BREP (for example, after the 24-hour cleanup), the endpoint falls back to generating the export from the supplied inputs. All errors use the standard format of section 2.3a of chapter 2. A successful request still returns the file as an attachment. The old unused `api/design/cad` route has been removed.

### 6. Storage and Cleanup
`generate_cad_models` writes `{request_id}_{section}.brep` plus a sibling `.stl` into `file_storage/cad_models/` for every requested section, and a `.parts.json` manifest for the merged `Model` section. The same `request_id` is returned in the unified design result and used by the export endpoints. `clean_temporary_files`, scheduled daily by Celery Beat, deletes CAD files and report folders older than 24 hours; converted export files are temporary and removed immediately after the response, while the stored BREP is kept.

### 7. CAD Image Download
File → **Save Cad Image** sets `screenshotTrigger`; `ScreenshotCapture` then calls `toBlob` on the live R3F canvas and offers PNG, JPEG, BMP or TIFF. No backend task runs and no geometry is rebuilt: the image is the already-rendered CAD viewport. The handler warns when the current design has no CAD model, so an unsafe design or a failed model cannot produce a blank image.

Report generation has a separate server-side image path. It can use the report task's solved module for colored OpenCASCADE/Qt rendering. If that headless renderer fails, it reuses the existing `Model` STL or BREP from the report's CAD work (generating STL from BREP only if needed) and then tries VTK/Open3D fallbacks. This is report-image reuse, not a separate design calculation from the report task.
