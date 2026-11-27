# Product vision

## Mission

**Make advanced medical imaging accessible to everyone.** Complex technology inside — a simple
interface outside.

JawView is a browser-based platform for turning dental and maxillofacial imaging into
interactive 3D anatomy that doctors can work with and patients can understand. It is not a
medical device and does not acquire images: it works with images and anatomical models that
already exist.

## Affordability thesis (since v0.2)

True 3D imaging of the jaw needs CBCT, which is costly and not available in every clinic. A
panoramic X-ray is routine almost everywhere. **The platform must be affordable, so we make 3D
from 2D**: JawView turns an ordinary panoramic into an *estimated*, personalised 3D jaw that a
doctor can show and a patient can understand — in a browser, on an ordinary PC, with nothing
uploaded. See [XRAY_TO_3D.md](XRAY_TO_3D.md).

Positioning: **3D from an ordinary X-ray for understanding and consultation; CBCT for surgery.**

## Problem hypotheses

These are **hypotheses to validate** through user research ([RESEARCH_PLAN.md](RESEARCH_PLAN.md)),
not established facts:

1. A CBCT/CT study is hundreds of files; a patient or a non-specialist cannot open it.
2. Professional viewers need installation, training, a powerful PC and paid licences.
3. Patients struggle to understand explanations based on 2D slices.
4. Building a separate anatomical 3D model requires specialist work.
5. Small clinics have limited budgets and IT support.
6. Sharing imaging data between patient and specialist is inconvenient.
7. CBCT is not affordable or available for many patients and clinics, while a panoramic X-ray usually is; a 3D estimate from it would help explanation and consultation.

## Audience

- **Now (research prototype):** dentists, diagnostic centres, patients, medical students, researchers.
- **Later:** orthodontists, implantologists, maxillofacial surgeons, medical institutions,
  3D-printing labs.

## Principles

- **Runs in the browser, locally.** Privacy by design: data stays on the device unless the user
  explicitly decides otherwise in a future, consented workflow.
- **Honest output.** Synthetic data is labelled as synthetic; AI demonstrations are labelled as
  demonstrations; uncertainty is shown, not hidden; a specialist reviews AI output.
- **Works on ordinary hardware.** Target: a typical clinic PC or a phone for patient view.
- **Modular.** Viewer, imaging, AI and patient features are separate modules behind contracts.

## Long-term modules

| Module | Scope | Status |
|---|---|---|
| Core | import, 3D visualisation, anatomical object management, navigation | v0.1 (3D models only) |
| Core — imaging | DICOM / CBCT import, 2D slices, MPR — mainly for validation and ground truth | planned v0.5 |
| Core — measurements | distances/angles in mm | planned, only after geometric accuracy is verified |
| AI (CBCT) | tooth segmentation, upper/lower jaw separation, structure separation, FDI numbering, quality assessment, uncertainty display, specialist review & correction | demonstration only; after v0.5 |
| Edge AI (research) | local inference, model optimisation for ordinary PCs, lower RAM/compute, offline use, benchmarks vs existing algorithms | built into the X-ray line: ONNX in the browser from v0.3 |
| Patient | personal anatomy model, doctor explanations, interactive teeth, keeping provided materials | v0.1 demo with synthetic model |
| Surgical | virtual surgery planning, maxillofacial, implantology, 3D-print preparation | only after medical and regulatory validation |
| **X-Ray AI — core** | estimated personalised 3D from a panoramic X-ray: manual annotation now, in-browser neural detection next, 2D→3D shape learning from CBCT-derived training pairs | v0.2 manual (in app); neural v0.3; shape research v0.4 |

### Caveat on X-Ray AI

A single 2D X-ray cannot reliably reconstruct an individual's 3D anatomy: depth information is
lost by projection. Any result would be a statistical estimate of plausible anatomy, not a
measurement of the patient. JawView will **never position X-ray-based 3D as a replacement for
CT/CBCT**: every estimated model is labelled "Estimated 3D from a 2D X-ray — not a measured
reconstruction", gets no mm measurements, and is not for surgery or implant planning. 2D can
give tooth presence, numbering, implants/crowns, approximate root length and tilt and arch
proportions; it cannot give bone thickness, the nerve canal position or mm accuracy.

## What JawView is not

- Not a diagnostic tool; it does not detect or interpret pathology.
- Not a CT/CBCT replacement; estimated 3D is for understanding and consultation, not surgery.
- Not a treatment-advice chatbot.
- Not certified or clinically validated (as of v0.1).

## Success for v0.1

A jury, a dentist or a patient can open a link, rotate a 3D jaw, select a tooth from the model
or from the chart, hide and isolate structures, import their own STL/GLB, switch language and
see exactly what is real and what is a demonstration — on an ordinary laptop or phone, with
nothing uploaded.
