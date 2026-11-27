# Research plan

JawView is a research-based startup project. This plan lists the experiments that turn
hypotheses into evidence. Results are recorded only after they are measured; until then every
row says "not measured".

## 1. Rendering and load performance

- **Question:** does interactive 3D anatomy run smoothly on the hardware our users actually have?
- **Method:** fixed scenes (synthetic demo; STL/GLB at 100k, 1M, 5M triangles). Measure time
  to first frame, frame time during scripted rotation (median and 95th percentile), and import
  parse time. Chrome performance panel + in-app frame counter. 5 runs per cell, cold and warm.
- **Hardware profiles:** typical clinic desktop (integrated GPU), mid-range laptop, budget
  Android phone, iPhone.
- **Output:** table in [PERFORMANCE.md](PERFORMANCE.md).

## 2. Memory and leaks

- Peak JS heap and GPU memory when loading models of increasing size.
- Leak test: load → switch to demo → load again, ×20; heap after GC must return to baseline
  within a documented tolerance.
- Size limit validation: confirm the 200 MB soft limit is appropriate or adjust.

## 3. Segmentation accuracy protocol (CBCT, after v0.5)

- Held-out test set with expert annotations; licence and ethics documented.
- Metrics: Dice/IoU, HD95, ASD, tooth detection precision/recall, FDI accuracy,
  uncertainty calibration — see [AI_INTEGRATION.md](AI_INTEGRATION.md#evaluation-protocol-to-measure-later--no-numbers-are-claimed).
- Inter-rater agreement between two specialists as the reference ceiling.
- Failure-case review: metal artefacts, missing teeth, mixed dentition, low-dose scans.

## 4. DICOM compatibility (v0.5)

- Matrix: vendor × transfer syntax × single/multi-frame × slice spacing regularity.
- Each cell: grouping correct, sorting correct, volume geometry matches reference viewer.
- Matrix lives in [DICOM_INTEGRATION.md](DICOM_INTEGRATION.md#compatibility-matrix-to-be-filled).

## 5. Edge AI benchmarks (see 7.6 for the X-ray detector)

- Same model as baseline exported to ONNX; FP32 vs FP16 vs INT8.
- ONNX Runtime Web with WebGPU and WASM backends vs local Python service.
- Measure latency, peak memory, model size and accuracy delta on the same test set.

## 6. User research — validating the problem

The problem statements in [PRODUCT_VISION.md](PRODUCT_VISION.md) are hypotheses.

| Group | Method | What we want to learn |
|---|---|---|
| Dentists / maxillofacial surgeons (target 8–12) | semi-structured interviews + task-based usability test of v0.1 | current tools, pain points, time spent, what would make a browser viewer trustworthy |
| Diagnostic centre staff (target 3–5) | interviews | how studies are delivered to patients and doctors; data-sharing friction |
| Patients (target 10–15, adults, consented) | comprehension test: 2D explanation vs 3D Patient Mode | does 3D improve understanding? perceived anxiety / trust |
| Medical students (target 10) | usability test | learning value of interactive anatomy |

- Measures: task success, time on task, System Usability Scale, comprehension quiz, qualitative themes.
- Ethics: informed consent, no real patient data in v0.1 sessions (synthetic model only),
  anonymised notes.
- Decision rule: a hypothesis is "supported" only with consistent evidence across interviews;
  otherwise we revise the product direction.

## 7. X-ray → estimated 3D (core research line since v0.2)

Method and claims: [XRAY_TO_3D.md](XRAY_TO_3D.md). No number below exists yet — every row is
"not measured" until the experiment is run.

### Datasets (licence check required before any use)

| Dataset | What it gives | Licence caveat |
|---|---|---|
| DENTEX (MICCAI 2023 challenge, panoramic X-rays) | tooth detection / FDI enumeration labels on panoramics | check the published licence terms (research / non-commercial restrictions may apply) and attribution requirements before training a model we distribute |
| Tufts Dental Database | panoramic radiographs with tooth and abnormality annotations | access by request, research use agreement; redistribution of images is not allowed — verify whether trained weights may be distributed |
| Public CBCT sets (e.g. those used for dental CBCT segmentation challenges) | volumes for DRR synthesis and 3D ground truth | each set has its own terms; many are research-only; record the terms in ASSET_LICENSES.md before use |
| Own data (pilot clinics) | real panoramic + CBCT pairs of the same patient | only with ethics approval, informed consent, de-identification, local processing |

We will not use any dataset whose terms we have not read and recorded.

### Experiments

| # | Question | Method | Metric |
|---|---|---|---|
| 7.1 | Can a browser-sized detector find and number teeth? | train detector (Faster R-CNN / RetinaNet class) on licensed panoramics, held-out test split by patient | mAP@0.5, per-FDI precision / recall, numbering accuracy, status (implant / crown) accuracy |
| 7.2 | How close is the estimated 3D to the real anatomy? | panoramic + CBCT pairs; estimate from the panoramic (template-only, manual, model); register to CBCT surfaces | per-tooth and arch surface error in mm (mean, 95th percentile); root length and tilt error |
| 7.3 | Do DRRs help? | train 2D→3D regression on DRRs synthesised from CBCT; test on **real** panoramics | same as 7.2, compared with and without DRR pre-training |
| 7.4 | Do doctors agree on manual annotation? | 2–3 dentists annotate the same images | inter-rater agreement on status, root scale, tilt |
| 7.5 | Does the estimated 3D improve patient understanding vs 2D alone? | randomised within-subject comparison: explanation with panoramic only vs panoramic + estimated 3D | comprehension quiz, confidence, perceived clarity, time; qualitative feedback |
| 7.6 | Is in-browser inference practical? | ONNX FP32 / FP16 / INT8; WebGPU vs WASM; hardware profiles from §1 | latency (median, p95), peak memory, model size, accuracy delta vs FP32 |

Decision rule for 7.2–7.3: the approach continues only if the model beats the template-only
baseline on real panoramics with a margin larger than inter-rater variability.

## Status

| Experiment | Status |
|---|---|
| 1. Rendering / load | planned — first numbers for v0.1 exit |
| 2. Memory / leaks | planned — v0.1 exit |
| 3. Segmentation accuracy (CBCT) | planned — after v0.5 |
| 4. DICOM compatibility | planned — v0.5 |
| 5. Edge AI | merged into 7.6 — v0.3 |
| 6. User research | planned — start during v0.2 |
| 7.1 Detection | planned — v0.3 |
| 7.2–7.3 2D→3D vs CBCT | planned — v0.4 |
| 7.4 Inter-rater | planned — v0.2–v0.3 |
| 7.5 Patient understanding | planned — v0.2 onward, pilot v0.6 |
| 7.6 In-browser inference | planned — v0.3 |
