# Roadmap

Versions are research milestones, not release dates. Each one has exit criteria that must be
met — and documented — before the next begins. Nothing here is a promise of clinical use.

**Direction since v0.2:** CBCT is costly and not available everywhere, so the core research
line is **2D X-ray → estimated personalised 3D** ([XRAY_TO_3D.md](XRAY_TO_3D.md)). CBCT/DICOM
work moves later and serves mainly as validation and ground truth.

## v0.1 — Interactive Research Prototype (done)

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

## v0.2 — X-ray → estimated 3D, manual (current)

**Goal:** a doctor turns a panoramic X-ray into a personalised parametric 3D jaw by hand.

- `/xray`: local panoramic load (memory only) + synthetic sample panoramic
- Calibration guide lines; per-tooth FDI status (present / missing / implant / crown),
  root length and tilt; arch width / depth, bone height
- Parametric 3D jaw generated live; opens in the workspace and Patient Mode as an
  `xray-estimate` case, permanently labelled "Estimated 3D from a 2D X-ray — not a measured
  reconstruction"
- Neural plumbing: `XrayEstimationProvider`, `NeuralOnnxProvider`, model manifest contract,
  Python research project `research/xray2d3d/` — no trained weights

**Exit criteria:** the full manual flow works offline on the synthetic sample and on a
user-supplied image; nothing is uploaded or persisted (e2e-checked); "Neural model: not
installed" shown honestly when no weights exist; estimate label visible everywhere the
estimated model appears; no mm measurements on estimates.

## v0.3 — Neural tooth detection

**Goal:** a trained detector pre-fills the annotation; the doctor reviews.

- Detector (Faster R-CNN / RetinaNet class) trained on licensed panoramic datasets
  (e.g. DENTEX, Tufts Dental Database — after licence check), exported to ONNX
- In-browser inference via onnxruntime-web (WebGPU / WASM), offline
- Model suggestions marked `origin: 'model'`; accept / edit / reject per tooth

**Exit criteria:** detection mAP and per-FDI precision/recall measured on a held-out set and
reported with limitations ([RESEARCH_PLAN.md](RESEARCH_PLAN.md)); in-browser latency and memory
measured on target hardware; model and data licences documented in
[ASSET_LICENSES.md](ASSET_LICENSES.md); review step mandatory in the UI.

## v0.4 — 2D → 3D shape research

**Goal:** learn personalised shape parameters from the image instead of only the doctor's input.

- DRR synthesis from CBCT volumes: one CBCT → many panoramic-like projections with known 3D
- Regression of `JawEstimateParams` (and later per-tooth shape) from the image
- Evaluation against real CBCT of the same patients

**Exit criteria:** surface error in mm vs CBCT measured on real panoramics (not only DRRs),
compared against the template-only and manual baselines; failure cases documented; decision
record on whether the approach is worth continuing.

## v0.5 — DICOM / CBCT viewer for validation and ground truth

**Goal:** open CBCT in the browser to compare estimates with measured anatomy.

- DICOM file / folder / ZIP import, metadata validation, study/series grouping, anonymisation check
- Volume construction with correct spatial sorting and spacing; axial / coronal / sagittal MPR
- Side-by-side: estimated 3D vs CBCT for the same patient
- Measurements only after geometric accuracy is verified

**Exit criteria:** compatibility matrix in [DICOM_INTEGRATION.md](DICOM_INTEGRATION.md) filled
for the test datasets; geometric verification passed on reference data; memory released after
closing a study.

## v0.6 — Controlled pilot with clinics

**Goal:** structured feedback from real users under research conditions.

- Pilot with a small number of clinics / dentists and consenting patients
- Ethics approval / informed consent as required locally; data-handling agreement
- Comprehension study: 2D alone vs 2D + estimated 3D ([RESEARCH_PLAN.md](RESEARCH_PLAN.md))

**Exit criteria:** pilot report with findings and limitations; regulatory pathway assessment
(what would be needed for any clinical use); go / no-go decision for the next stage.

## Not planned before validation

Surgical planning, implantology tools, 3D-print preparation, mm measurements on estimated
models. CBCT remains necessary for surgery and implant planning.
