# DICOM integration plan

**Status: not implemented in v0.1.** DICOM (`.dcm`) and ZIP files are recognised by the
Import Center and answered with "DICOM processing — coming in the next research build."
No reconstruction is simulated. `src/engines/imaging/` is reserved for this module.

## Pipeline

```
import (files / folder / ZIP, local only)
  → metadata validation       (is it DICOM? required tags present? modality supported?)
  → anonymisation check        (warn if PHI tags are populated; never persist them)
  → study / series grouping    (StudyInstanceUID → SeriesInstanceUID)
  → pixel decoding             (Transfer Syntax: uncompressed, JPEG baseline/lossless, JPEG-LS, JPEG 2000, RLE)
  → spatial sorting            (project ImagePositionPatient onto the slice normal)
  → volume construction        (spacing, orientation, rescale slope/intercept)
  → MPR                        (axial / coronal / sagittal)
  → volume rendering
  → AI segmentation            (see AI_INTEGRATION.md)
  → surface reconstruction     (meshes into the existing JawScene / caseStore)
```

## DICOM tags to handle

| Tag | Keyword | Use |
|---|---|---|
| (0020,000D) | StudyInstanceUID | group studies |
| (0020,000E) | SeriesInstanceUID | group series; detect mixed series |
| (0008,0060) | Modality | accept CT (CBCT is usually stored as CT) |
| (0020,0032) | ImagePositionPatient | slice position, sorting, spacing |
| (0020,0037) | ImageOrientationPatient | slice normal, oblique detection |
| (0028,0030) | PixelSpacing | in-plane spacing |
| (0018,0050) | SliceThickness | sanity check only (do not use as spacing) |
| (0028,0010/0011) | Rows / Columns | dimensions, consistency |
| (0028,0100/0101/0103) | BitsAllocated / BitsStored / PixelRepresentation | decoding |
| (0028,1052/1053) | RescaleIntercept / RescaleSlope | HU conversion |
| (0028,1050/1051) | WindowCenter / WindowWidth | default display |
| (0002,0010) | TransferSyntaxUID | choose decoder |
| (0028,0008) | NumberOfFrames | multi-frame objects |
| (5200,9229/9230) | Shared / Per-frame Functional Groups | enhanced multi-frame geometry |
| (0020,0013) | InstanceNumber | fallback ordering only |
| (0010,xxxx) | Patient module | PHI — detect, warn, never store |

Practical issues to cover: missing or duplicated slices, non-uniform spacing, gantry tilt,
mixed orientations in one series, vendor-specific private tags, multi-frame vs single-frame
storage, very large series vs browser memory.

## Libraries (future, not installed)

- **Cornerstone3D**: `@cornerstonejs/core` (rendering engine, volumes, viewports),
  `@cornerstonejs/tools` (crosshairs, window/level, segmentation tools),
  `@cornerstonejs/dicom-image-loader` (parsing + decoding codecs in web workers).
- `dicom-parser` (used by the loader) for metadata.
- VTK.js (used under Cornerstone3D) for volume rendering and surface extraction.

Integration approach: a separate `engines/imaging` module exposing a framework-free API
(`openStudy(files) → StudySummary`, `buildVolume(seriesUid)`), with the Cornerstone viewports
mounted in the Quad View panels. Mesh outputs flow into `sceneRegistry` + `caseStore` exactly
like imported models, with `source` extended to distinguish volume-derived surfaces.

## Readiness criteria (before enabling DICOM in the UI)

1. All files are processed locally; an automated test proves no network egress.
2. PHI detection works on the test set; the user is warned; nothing is persisted.
3. Series grouping and spatial sorting are correct on every dataset in the compatibility matrix.
4. Volume geometry (spacing, orientation) matches a reference viewer (e.g. 3D Slicer) within a
   documented tolerance.
5. Unsupported transfer syntaxes and broken series produce explicit errors, never partial
   "best guess" volumes.
6. Memory is released after closing a study (measured).
7. Load time and peak memory are measured and recorded in [PERFORMANCE.md](PERFORMANCE.md).

## Candidate test datasets

To be evaluated; **each licence must be read and recorded before use**, and data must not be
committed to this repository.

| Dataset | Content | Licence caveat |
|---|---|---|
| Public CBCT/CT tooth-segmentation challenge datasets (e.g. ToothFairy series) | dental CBCT with annotations | research licence / registration; check redistribution and commercial terms |
| Dataset released with DentalSegmentator (Zenodo) | dental CBCT with segmentations | check per-file licence and terms of the underlying sources |
| The Cancer Imaging Archive (TCIA) head & neck collections | CT DICOM | per-collection licence (often CC BY / restricted); data-use agreements may apply |
| Pydicom / dcmtk sample files | small DICOM test files incl. multiple transfer syntaxes | check per-file licence; good for decoder coverage, not anatomy |
| Self-made phantom scans (future partner) | known geometry for accuracy checks | requires agreement; anonymised |

## Compatibility matrix (to be filled)

| Dataset / source | Vendor | Transfer syntax | Multi-frame | Groups OK | Sorting OK | Volume OK | Notes |
|---|---|---|---|---|---|---|---|
| — | — | — | — | not tested | not tested | not tested | |
