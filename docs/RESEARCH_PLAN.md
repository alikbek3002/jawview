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

## 3. Segmentation accuracy protocol (v0.4+)

- Held-out test set with expert annotations; licence and ethics documented.
- Metrics: Dice/IoU, HD95, ASD, tooth detection precision/recall, FDI accuracy,
  uncertainty calibration — see [AI_INTEGRATION.md](AI_INTEGRATION.md#evaluation-protocol-to-measure-later--no-numbers-are-claimed).
- Inter-rater agreement between two specialists as the reference ceiling.
- Failure-case review: metal artefacts, missing teeth, mixed dentition, low-dose scans.

## 4. DICOM compatibility (v0.2–v0.3)

- Matrix: vendor × transfer syntax × single/multi-frame × slice spacing regularity.
- Each cell: grouping correct, sorting correct, volume geometry matches reference viewer.
- Matrix lives in [DICOM_INTEGRATION.md](DICOM_INTEGRATION.md#compatibility-matrix-to-be-filled).

## 5. Edge AI benchmarks (v0.5)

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

## Status

| Experiment | Status |
|---|---|
| 1. Rendering / load | planned — first numbers for v0.1 exit |
| 2. Memory / leaks | planned — v0.1 exit |
| 3. Segmentation accuracy | planned — v0.4 |
| 4. DICOM compatibility | planned — v0.2–v0.3 |
| 5. Edge AI | planned — v0.5 |
| 6. User research | planned — start during v0.1–v0.2 |
