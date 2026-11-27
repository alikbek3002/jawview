# xray2d3d — panoramic X-ray (OPG) → approximate personalised 3D jaw

Research code. **No model has been trained yet and no results exist.** Nothing here is a
medical device; outputs are suggestions that a dentist reviews.

## Goal and honest limits

CBCT is expensive and rare in Kyrgyz clinics; panoramic X-rays (OPG) are common. We want to
personalise JawView's parametric 3D jaw from a single OPG.

A single 2D projection **cannot** recover individual 3D anatomy: depth, bucco-lingual
position, bone thickness, canal positions and millimetre accuracy are lost. OPG magnification
also varies across the image and between devices. The realistic target is a *plausible,
personalised approximation*, never a CBCT replacement.

## Stages

| Stage | What | Status |
|---|---|---|
| 1 | Manual annotation in the browser (`ManualAnnotationProvider`) | in the app |
| 2 | Detector: find and number teeth (FDI) on the OPG, classify present / missing / implant / crown → fills `JawEstimateParams` (status, rough root length). Runs in the browser via ONNX Runtime Web. | **plumbing ready, needs data + training** |
| 3 | 2D→3D shape regression trained on DRRs synthesised from CBCT (`drr/`, `stage3/README.md`) | research plan + DRR generator |

## Contract with the web app

`public/models/xray/manifest.json` + `src/engines/xray/neural/manifest.ts`.
Input `[1,3,S,S]` float32, grayscale replicated, letterboxed (centred, pad 0), cropped to the
doctor's calibration lines + 8 % margin, values `pixel/255` (the torchvision model normalises
internally). Outputs `boxes [N,4]` xyxy normalised to S, `scores [N]`, `labels [N]` with
`label = fdi_index * 4 + status_index` (orders in `common.py`, identical to the manifest).
`common.py` must stay in sync with `src/engines/xray/neural/processing.ts`.

## Train and drop in a model

```bash
cd research/xray2d3d
python -m venv .venv && .venv/Scripts/activate        # Windows; source .venv/bin/activate elsewhere
pip install -r requirements.txt
# put data OUTSIDE git, e.g. research/xray2d3d/data/ (ignored)
python train_detector.py --images data/dentex/xrays --train-json data/dentex/train.json \
    --val-json data/dentex/val.json --out runs/det1 --epochs 40
python eval_detector.py --ckpt runs/det1/best.pt --images data/dentex/xrays --json data/dentex/val.json
python export_onnx.py --ckpt runs/det1/best.pt --out ../../public/models/xray \
    --trained-on "DENTEX quadrant-enumeration, train split n=..." --license "<after review>" \
    --metrics runs/det1/metrics.json
```

`export_onnx.py` writes `teeth-detector.onnx` and rewrites `manifest.json` with
`status: "trained"`. The `.onnx` is git-ignored: weights are distributed separately after
licence review. Reload `/xray` — `NeuralOnnxProvider.availability()` becomes `null`.

Split train/val **by patient**, not by image. Report metrics only from `eval_detector.py`
with its limitations section.

## Data sources to evaluate (verify licences before any use)

| Dataset | Content | Licence note |
|---|---|---|
| **DENTEX** (MICCAI 2023 challenge) | ~1000+ panoramics; hierarchical labels: quadrant, enumeration, diagnosis (caries, deep caries, periapical lesion, impacted) | Published as CC BY-NC-SA 4.0 at time of writing → **non-commercial**; check the current terms and whether a commercial product may use derived weights. No implant/crown labels → we must annotate status ourselves. |
| **Tufts Dental Database** | 1000 panoramics with tooth/abnormality masks, expert gaze | Research licence/agreement required — read it; commercial use likely restricted. |
| **ToothFairy / ToothFairy2** (MICCAI) | CBCT with inferior alveolar canal / multi-structure (incl. teeth) labels → DRR source for Stage 3 | Check licence (non-commercial terms at time of writing). |
| Other CBCT tooth sets (e.g. published CBCT instance-segmentation datasets) | CBCT + per-tooth masks → DRR pairs | Verify licence and consent statement per dataset. |
| Own clinic data (Bishkek) | real target domain, implants/crowns | Needs ethics approval, written informed consent, de-identification, data-processing agreement. |

Licences of data propagate to weights in practice: a model trained only on NC data should be
treated as non-commercial until legal review says otherwise. Do not add AGPL code (e.g.
Ultralytics YOLO) — the browser app would have to be AGPL; we use torchvision (BSD).

## Ethics and privacy

- No patient data, DICOM, NIfTI or weights in git (`.gitignore` blocks common formats).
- De-identify before data leaves the clinic: strip DICOM tags, burned-in text on OPGs
  (name, date, clinic), file names.
- Written informed consent covering research use; ethics committee approval for own data.
- In the product, inference runs locally in the browser; images are never uploaded.

## Layout

```
common.py              label scheme + letterbox (mirror of the web code)
model.py               Faster R-CNN (MobileNetV3 or ResNet50-FPN v2)
datasets/dentex.py     COCO-style DENTEX loader → FDI labels
train_detector.py      training loop, checkpoints
eval_detector.py       mAP@0.5 per FDI + honest report template
export_onnx.py         ONNX export + manifest.json
drr/generate_drr.py    CBCT (NIfTI) → panoramic-like DRR + 2D label projection + 3D tooth targets
stage3/README.md       2D→3D regression plan
```

Note: the local package is named `datasets`; run scripts from this folder so it is not
confused with the HuggingFace `datasets` package.
