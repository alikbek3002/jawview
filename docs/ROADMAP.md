# Roadmap

Versions are research milestones, not release dates. Each one has exit criteria that must be
met — and documented — before the next begins. Nothing here is a promise of clinical use.

## v0.1 — Interactive Research Prototype (current)

**Goal:** prove the interaction model and a modular architecture ready for imaging and AI.

- Interactive 3D engine (rotate, zoom, pan, presets, picking, hover/selection, opacity, hide, isolate)
- Procedural synthetic jaw with 32 FDI-numbered teeth; offline
- Workspace, Dashboard, Landing, Patient Mode; FDI dental chart linked to 3D
- Local import of GLB / GLTF / STL; clear errors for DICOM, images, unsupported files
- AI Studio demonstration through the `SegmentationProvider` abstraction (no inference)
- EN / RU / KG; export of screenshot, demo GLB, notes

**Exit criteria:** typecheck and production build pass; unit + e2e tests for main flows pass;
no network requests leave the device during import; all demo/synthetic content labelled;
docs match the implemented behaviour; first performance measurements recorded in
[PERFORMANCE.md](PERFORMANCE.md).

## v0.2 — Medical Image Import

**Goal:** open real (anonymised, properly licensed) imaging data in the browser.

- DICOM file / folder / ZIP import with metadata validation and study/series grouping
- Anonymisation check and warning before display; no PHI persisted
- Single-series 2D slice viewer with window/level
- OBJ import

**Exit criteria:** compatibility matrix filled for the test datasets in
[DICOM_INTEGRATION.md](DICOM_INTEGRATION.md); malformed and unsupported series rejected with
clear messages; memory released after closing a study.

## v0.3 — DICOM Viewer and MPR

**Goal:** volumetric viewing comparable to basic clinical viewers for CBCT.

- Volume construction with correct spatial sorting and spacing
- Axial / coronal / sagittal MPR synchronised with crosshair; Quad View with real data
- Volume rendering; surface extraction from thresholds as a *visualisation*
- Measurements only after geometric accuracy is verified against phantoms/known spacing

**Exit criteria:** geometric verification protocol passed on reference data; MPR matches a
reference viewer on the test set; load time and memory measured on target hardware.

## v0.4 — Real AI Segmentation

**Goal:** replace the demonstration with real segmentation through `MedicalSegmentationProvider`.

- Tooth and jaw segmentation baseline (e.g. nnU-Net / DentalSegmentator after licence check)
- Local service (FastAPI) running on the user's machine or clinic network
- FDI numbering, uncertainty display, specialist review and correction UI

**Exit criteria:** evaluation protocol from [AI_INTEGRATION.md](AI_INTEGRATION.md) executed on a
held-out dataset with metrics *measured and reported with their limitations*; human-review
step mandatory in the UI; model and data licences documented.

## v0.5 — Edge AI Research

**Goal:** run segmentation on ordinary PCs without a server.

- ONNX export, quantisation / pruning experiments, ONNX Runtime Web (WebGPU / WASM)
- Memory and latency benchmarks vs the v0.4 server baseline

**Exit criteria:** benchmark report in [PERFORMANCE.md](PERFORMANCE.md) with hardware specs;
accuracy drop vs baseline measured; decision record on edge vs local-service deployment.

## v0.6 — Controlled Pilot

**Goal:** structured feedback from real users under research conditions.

- Pilot with a small number of clinics / dentists and consenting patients
- Ethics approval / informed consent as required locally; data-handling agreement
- Usability and comprehension studies from [RESEARCH_PLAN.md](RESEARCH_PLAN.md)

**Exit criteria:** pilot report with findings and limitations; regulatory pathway assessment
(what would be needed for any clinical use); go / no-go decision for the next stage.

## Not planned before validation

Surgical planning, implantology tools, 3D-print preparation, X-ray-to-3D estimation —
only after medical and regulatory validation (see [PRODUCT_VISION.md](PRODUCT_VISION.md)).
