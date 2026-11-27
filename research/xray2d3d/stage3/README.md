# Stage 3 — 2D → 3D shape regression (research plan, no results)

## Question

Given one panoramic X-ray, how close can we get to the patient's real 3D dentition compared
with the population template — and where does it fail?

## Data

1. CBCT volumes with per-tooth labels (licence-checked, de-identified).
2. `drr/generate_drr.py` turns each into a panoramic-like DRR, a 2D label projection and
   per-tooth 3D targets (centroid, long axis, length, volume) in millimetres.
3. Augment geometry of the focal trough (curve shape, thickness, magnification) so the model
   does not overfit our simplified projection.
4. A small set of **real OPG + CBCT pairs from the same patient** is required to measure the
   DRR → real OPG domain gap. Without it, no claim about real panoramics can be made.

## Model

Do not regress free-form voxels or meshes from one image. Predict a low-dimensional,
anatomically constrained description that drives our parametric jaw:

- per tooth: status, root-length scale, mesiodistal tilt, bucco-lingual inclination (weakly
  observable), PCA shape coefficients of a per-tooth-type statistical shape model built from
  the CBCT meshes;
- per jaw: arch width/depth, alveolar bone height.

Architecture: Stage-2 detector crops per tooth → shared CNN encoder → heads per parameter, with
the arch parameters from a global branch. Loss on parameters plus a differentiable surface
loss after decoding to meshes. Predict uncertainty (e.g. Gaussian NLL or ensembles); show it.

## Metrics (vs CBCT ground truth, per tooth, in mm)

- Mean and 95th-percentile surface distance (ASSD, HD95) of decoded tooth meshes.
- Root length error, apex position error, axis angle error.
- Always compared with two baselines: population template and template + Stage-2 statuses.
- Report per tooth type and per data source, with confidence intervals; separate DRR test
  results from real-OPG test results.

## What we will not claim

Measurements for surgery or implant planning, bone thickness, canal position, or any
diagnostic output. The result is an approximate visualisation for explanation and education.
