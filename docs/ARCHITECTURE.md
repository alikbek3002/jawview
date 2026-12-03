# Architecture (v0.2)

JawView v0.1 is a single-page React application. There is no backend: every computation runs
in the user's browser.

## Module map

```
src/
  app/App.tsx              router, lazy routes, i18n bootstrap
  pages/                   route composition only
    LandingPage  DashboardPage  WorkspacePage  CasesPage  PatientPage  SettingsPage
  features/                one folder per feature, owns its UI + i18n namespace
    viewer3d/              JawScene (R3F canvas, lights, controls, picking, camera transitions)
    workspace/             top bar, view bar, layouts, changes from the X-ray, status bar
    anatomy/               object tree, properties panel
    dental-chart/          FDI chart linked to caseStore selection
    import-center/         modal: drag & drop, validation, status, open
    ai-studio/             AI Studio panel driving a SegmentationProvider
    case-notes/            local notes for the current case
    export/                screenshot, GLB of demo model, notes JSON/TXT
    patient-mode/          simplified phone-friendly viewer
  engines/                 framework-free logic
    geometry/              syntheticJaw (procedural demo model), modelLoader (GLB/GLTF/STL)
    segmentation/          SegmentationProvider contract, DemoSegmentationProvider
    imaging/               reserved for DICOM (empty in v0.1)
  services/sceneRegistry.ts  live Three.js objects (non-reactive)
  stores/                  caseStore, viewerStore (zustand)
  data/                    demoAnatomy (36 objects), demoCases (JV-DEMO-001..003)
  types/anatomy.ts         shared domain contracts
  i18n/                    i18next setup + locales/{en,ru,kg}/<namespace>.json
  components/              shared layout, navigation, UI primitives
```

Dependency direction: `pages → features → (stores, engines, services) → types/data`.
Engines never import React; stores never hold GPU objects.

## State and data flow

```
                         ┌──────────────────────────┐
     Dashboard card ───▶ │        caseStore         │ ◀─── Import Center
     Clear session       │ currentCase (JawCase)    │      (loadImportedCase)
                         │  anatomyObjects[]        │
                         │  notes[]                 │
                         │ selectedObjectId         │
                         │ hoveredObjectId          │
                         │ isolatedObjectId         │
                         └──────┬─────────▲─────────┘
           subscribe (ids,      │         │  select / hover / setVisibility /
           visibility, opacity, │         │  setOpacity / isolate / showAll /
           colour, selection)   ▼         │  showArch / addNote
   ┌──────────────┐   ┌────────────────┐  │  ┌──────────────┐  ┌──────────────┐
   │  JawScene    │   │ Anatomy tree / │  │  │ Dental chart │  │ Patient mode │
   │  (picking →  │───┤ Properties     │──┴──│ (chart-tooth │  │ (showArch)   │
   │  select)     │   └────────────────┘     │  click)      │  └──────────────┘
   └──────┬───────┘                          └──────────────┘
          │ reads meshes by meshReference
          ▼
   ┌──────────────┐        ┌───────────────────────────────┐
   │ sceneRegistry│        │ viewerStore                   │
   │ meshes Map   │        │ activeTool, layout, grid,     │
   │ importedRoot │        │ cameraRequest {preset, nonce},│
   │ gl/scene/cam │        │ fps (measured or null), ...   │
   └──────────────┘        └───────────────────────────────┘
```

- **caseStore** is the single source of truth for anatomy state. Visibility is per object;
  an object is *effectively* visible only if it and all its ancestors are visible
  (`isEffectivelyVisible`). Opacity and colour cascade to the subtree. `isolate(id)` keeps the
  subtree and ancestors visible and hides everything else.
- **Selection is bidirectional**: clicking a mesh, a tree row or a chart cell all call
  `caseStore.select(id)`; every view highlights from the same `selectedObjectId`.
- **viewerStore camera requests** carry a nonce. Toolbar buttons call
  `requestCameraPreset('front' | … | 'reset')`; JawScene watches `cameraRequest.nonce` and
  animates the camera inside the render loop without React re-renders. Loading a demo case
  requests that case's preset.
- **sceneRegistry** keeps meshes, the imported root and the renderer/scene/camera outside
  React. Export reads `gl/scene/camera` from here.

## Import flow

```
File(s) from drop / browse
   │
   ▼
validateModelFiles(files)          engines/geometry/modelLoader
   │  ext check: glb | gltf | stl  → ok
   │  dcm | zip                    → 'dicom-not-yet'  (future module message)
   │  jpg | png | …                → 'image-not-3d'
   │  > MAX_MODEL_BYTES            → 'too-large'
   │  .gltf without its .bin/textures → 'missing-resources'
   ▼
loadModelFiles(...)                parsed locally (GLTFLoader / STLLoader),
   │                               centred + normalised, one AnatomyObject per mesh
   │                               (type 'mesh', source 'imported-file', no FDI)
   ▼
sceneRegistry.setImported(root, dispose)   previous import disposed first
   │
   ▼
caseStore.loadImportedCase(fileName, objects)   isDemo = false
```

Errors are `ModelLoadError` with a stable `code`, mapped to `import.errors.<code>` in i18n.
Object URLs for GLTF resources are revoked in `dispose()`. Switching back to a demo case
disposes the imported model.

## Segmentation abstraction

```
interface SegmentationProvider {
  getCapabilities()  prepareInput()  runSegmentation()
  getProgress()      cancel()        getResult()
}
```

v0.1 ships `DemoSegmentationProvider` only: it walks through four labelled steps and reveals
predefined anatomical objects via `caseStore.setVisibleSet`. `SegmentationJob.isSimulation`
is always `true` for it. The real `MedicalSegmentationProvider` is documented in
[AI_INTEGRATION.md](AI_INTEGRATION.md) and not implemented.

## Export

- **Screenshot** — PNG from the current WebGL canvas (`sceneRegistry.gl`).
- **GLB** — the local synthetic demo model via three's GLTFExporter.
- **Notes** — JSON/TXT of the current case notes.

Exports are generated in the browser and saved as downloads. Original user files are never
modified. Exports are not surgically accurate and are labelled accordingly.

## i18n

`i18n/index.ts` eagerly globs `locales/*/*.json` and merges each file as a top-level key of the
single `translation` namespace. Each feature owns its own file to avoid edit conflicts. The
chosen language is stored in localStorage (`jawview.lang`). `tests/unit/i18n.test.ts` enforces
key parity across en/ru/kg.

## Privacy boundaries

| Boundary | Rule |
|---|---|
| Network | No requests except loading the app itself from its origin. No analytics, CDNs at runtime, or AI APIs. Verified by an e2e test on the import flow. |
| Files | Read via File API in memory; never uploaded; never written to localStorage/IndexedDB. |
| Storage | localStorage: UI preferences only (language). |
| Memory | Imported geometry, materials, textures and Object URLs are disposed when replaced or on "Clear session". |
| Repository | `.gitignore` blocks DICOM/NIfTI/NRRD, private data folders, archives, `.env`. |

## Testing

- `tests/unit/` — Vitest: store logic, i18n parity, loaders/providers (owned by feature authors).
- `tests/e2e/main.spec.ts` — Playwright against the dev server on port 5180; reads store state
  through `window.__jawview` (dev builds only).

## X-ray → estimated 3D module (v0.2)

```
src/
  types/xray.ts                 ToothEstimate, JawEstimateParams, PanoramicCalibration,
                                XrayImageMeta, XrayEstimationProvider
  data/defaultEstimate.ts       population template (all multipliers = 1)
  engines/xray/
    calibration.ts              image-space guide lines ↔ tooth positions
    syntheticPanoramic.ts       our generated sample panoramic (labelled synthetic)
    ManualEstimationProvider.ts returns the template; the doctor annotates
    NeuralOnnxProvider.ts       onnxruntime-web detector (lazy); reads models/xray/manifest.json
    neural/                     runtime loading, pre/post-processing
  services/xraySession.ts       decoded image + meta, memory only (like sceneRegistry)
  features/xray-to-3d/          load step, image view with guide lines, annotate panel, editor store
  pages/XrayPage                /xray route composition
public/models/xray/manifest.json  model contract; status "not-trained", no weights shipped
research/xray2d3d/              Python: detector training, DRR synthesis, stage-3 regression, ONNX export
```

### Data flow

```
File / "use sample"
   │  decode in browser (createImageBitmap)
   ▼
xraySession  (memory only — never localStorage, never uploaded)
   │
   ▼
calibration (guide lines)  +  annotation (per FDI tooth: status, rootScale, tiltDeg; arch sliders)
   │            ▲
   │            └── XrayEstimationProvider.estimate()  manual → template
   │                                                    neural → suggestions, origin:'model'
   ▼
JawEstimateParams  (relative multipliers of a template — not measurements)
   │
   ▼
caseStore.loadEstimatedCase(params, meta)  /  caseStore.updateEstimate(params)
   │  currentCase.sourceType = 'xray-estimate'; missing teeth have no object
   ▼
engines/geometry/syntheticJaw.ts  parametric geometry  →  sceneRegistry  →  JawScene
   (workspace, chart and Patient Mode work unchanged; estimate label always shown)
```

Rules: `xraySession` is released on Clear session; neural inference runs only in the browser;
a missing or `not-trained` manifest makes `availability()` return a reason and the UI shows
"Neural model: not installed".
