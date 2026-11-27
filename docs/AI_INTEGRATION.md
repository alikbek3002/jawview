# AI integration plan

**Status in v0.1:** only `DemoSegmentationProvider` exists. It reveals predefined, synthetic
anatomical objects in four labelled steps and shows "AI demonstration — pre-segmented or
synthetic anatomy. No neural network inference is performed." No confidence scores, accuracy,
Dice or diagnoses are displayed or claimed anywhere.

## SegmentationProvider contract

Defined in `src/engines/segmentation/` (types in `src/types/anatomy.ts`):

| Method | Purpose |
|---|---|
| `getCapabilities()` | which tasks the provider supports (teeth, jaw separation, FDI numbering, uncertainty), input types, whether it runs locally |
| `prepareInput(case)` | build provider input from the current case (demo objects now; a volume later) |
| `runSegmentation()` | start a job, returns a `SegmentationJob` |
| `getProgress()` | `{ status, progress 0..1, stepKey }` |
| `cancel()` | stop the job and free resources |
| `getResult()` | `{ revealedObjectIds }` in v0.1; label maps / meshes later |

`SegmentationJob.isSimulation` is `true` for the demo provider and must be `false` only when a
real model actually ran. The UI shows the simulation banner whenever it is `true`.

## MedicalSegmentationProvider (planned, v0.4+)

### Deployment options

| Option | How | Pros | Cons |
|---|---|---|---|
| **A. Local service** | FastAPI + PyTorch on the user's PC or clinic server; browser talks to `localhost` / LAN only | full models (nnU-Net), GPU if available | needs installation; still no cloud |
| **B. Edge in browser** | model exported to ONNX, ONNX Runtime Web (WebGPU, WASM fallback) | zero install, fully offline | model size, memory and speed limits; accuracy loss from optimisation must be measured |

Plan: start with A as the research baseline, then study B in v0.5 ([ROADMAP.md](ROADMAP.md)).
Neither option sends data to third-party cloud services.

### Models

- **nnU-Net** as the training/inference framework for 3D segmentation.
- **DentalSegmentator** (nnU-Net-based, published for CBCT) as a candidate baseline —
  **only after checking the licence of the weights and the training data** for our intended use.
- Our own fine-tuning only with properly licensed and ethically sourced data.

### Outputs

- Label map aligned to the source volume (same spacing/orientation)
- Per-structure meshes (marching cubes + smoothing) fed into `sceneRegistry` and `caseStore`
- Tooth FDI labels **only when produced by a model trained for numbering**, marked as AI-proposed
- Per-structure uncertainty (e.g. ensemble / test-time augmentation variance) visualised as a
  heat-map or flag, not as a single "confidence %" badge

### Human review

- AI output is a **proposal**. A specialist accepts, corrects or rejects each structure.
- Edits are stored as a separate layer; the original output is preserved for audit.
- UI marks unreviewed AI structures distinctly from reviewed ones.

## Evaluation protocol (to measure later — no numbers are claimed)

Metrics to compute on a held-out test set that the model never saw:

| Metric | What it tells |
|---|---|
| Dice / IoU per structure | volume overlap |
| 95th percentile Hausdorff distance, average surface distance (mm) | boundary error |
| Tooth detection precision / recall | missed / extra teeth |
| FDI numbering accuracy | correct labels among detected teeth |
| Calibration of uncertainty vs error | is uncertainty useful? |
| Inference time and peak memory per hardware profile | feasibility on ordinary PCs |
| Expert correction time | practical value of AI proposals |

Reporting rules: report dataset, scanner/vendor mix, inclusion criteria, confidence intervals and
failure cases; report subgroup results where data allows; never present a number from a
different dataset as JawView's performance.

## Safety rules

- No pathology detection or diagnosis in scope.
- No AI output without a visible "AI-proposed, requires specialist review" label.
- No AI calls to external APIs with user files.
