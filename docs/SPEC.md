# JawView — Master Specification (v0.1, condensed from the founders' brief)

Team: Aalam Team (Bishkek, Kyrgyzstan). Category: MedTech, AI, digital dentistry, medical imaging, 3D reconstruction, edge computing. Early-stage startup entering a national innovation contest (research-based startups); later international contests incl. China.

## Problem (product hypotheses — to be validated by user research)
- Imaging studies contain hundreds of files; laypeople cannot open them.
- Professional software: complex UI, installation, training, powerful PCs, paid licenses.
- Patients struggle to understand 2D-based explanations.
- Preparing separate anatomical 3D models needs specialist work.
- Small clinics have limited money and IT.
- Sharing imaging data between patients and specialists is inconvenient.

## Mission
"Make advanced medical imaging accessible to everyone." Complex technology inside — simple interface outside.
JawView is NOT a medical device and does not produce X-rays; it works with already acquired images and anatomical models.

## Long-term modules
- **Core**: import, 2D slices, 3D visualization, anatomical object management, navigation, measurements (only after geometric accuracy is verified).
- **AI**: automatic tooth segmentation, upper/lower jaw separation, structure separation, FDI numbering, segmentation quality assessment, uncertainty display, specialist review/correction.
- **Edge AI** (research): local inference, model optimization for ordinary PCs, lower RAM/compute, offline, benchmark vs existing algorithms.
- **Patient**: personal anatomy model, doctor explanations, interactive teeth, save provided materials.
- **Surgical** (after medical & regulatory validation): virtual surgery planning, maxillofacial surgery, implantology tools, 3D-print preparation.
- **X-Ray AI** (research): estimating plausible 3D anatomy from one or more 2D X-rays. A single X-ray cannot reliably reconstruct individual anatomy. Never position it as a CT replacement.

## v0.1 Interactive Research Prototype — scope
Real interactive 3D engine, modular architecture ready for imaging + AI. No neural network training, no complex backend, no payments, no cloud storage, no registration. Focus: UI quality, interactivity, performance, modularity.

Audience: dentists, diagnostic centers, patients, medical students, researchers. Future: orthodontists, implantologists, maxillofacial surgeons, institutions, 3D-print labs.

## Stack
React + TypeScript strict + Vite + Tailwind + Three.js + React Three Fiber + Drei + Zustand + React Router + Lucide + i18next + Vitest + Playwright. Future (do NOT install now): Cornerstone3D (@cornerstonejs/core, tools, dicom-image-loader), VTK.js; Python, FastAPI, PyTorch, nnU-Net, ONNX Runtime, DentalSegmentator (as research baseline after license check).

## Design
Premium medical-tech workspace: pro medical workstations + modern 3D tools, minimal, technological, dense without noise. NOT a template AI SaaS: no gradient overload, no giant headings, no pointless cards. Palette: bg #0B1118, bg-2 #101923, panel #141F2B, border #263545, accent #43D9BA, accent-2 #38A9C4, text #EAF1F7, text-2 #8C9DAD, warn #E5B567, error #EF7272. Inter / system fallback. Dark theme default; light theme possible later. Reference principles of Figma, Blender, 3D Slicer — don't copy.

## Routes
`/` Landing · `/dashboard` · `/workspace` (main priority) · `/cases` · `/patient` · `/settings`.

## Landing
Header: logo, Product, Technology, For Doctors, For Patients, Language, Launch App.
Hero: "Advanced medical imaging. / Accessible to everyone." Sub: "Transform dental imaging into interactive 3D anatomy. Explore, visualize and understand medical data through an intuitive digital workspace." Buttons: Launch JawView, Explore Demo. Real interactive 3D jaw (the same JawScene component) in hero — never a static image.
Sections: How It Works · Interactive 3D Anatomy · AI-Assisted Visualization (future) · Privacy by Design · Built for Doctors and Patients · Research and Technology · Footer.
NO invented clients, testimonials, partners, certificates, medical achievements or accuracy stats.

## Dashboard
Open Workspace, Import 3D Model, Open Demo Case, Recent Demo Cases, System Status, Research Prototype version. Demo case cards JV-DEMO-001 Full Jaw Anatomy, JV-DEMO-002 Mandibular Anatomy, JV-DEMO-003 Individual Teeth Exploration — synthetic IDs only, no invented medical histories; cards open the matching demo in the workspace.

## Workspace (most important)
Fills the screen.
- **Top bar** 56–64px: logo, workspace title, current case, Import, Demo Case, Export, Patient Mode, Settings, language, local processing indicator.
- **Left toolbar** 48–60px: Select, Rotate, Pan, Zoom, Reset Camera, Front, Side, Top, Toggle Grid, Fullscreen, Measurements (disabled until scale is verified). Every implemented tool works, tooltips, active tool highlighted, unimplemented tools disabled with explanation.
- **Center layouts**: 3D Focus (default), Quad View (3D + three slice panels), Split View (3D + info panel). Slice panels in demo: either legit matching data, or clearly labelled synthetic illustration / empty state. Never imply unrelated medical images belong to the 3D model.
- **Right sidebar** 260–300px tabs: Anatomy (object tree + dental chart), Properties (selected object settings), AI Studio, Notes (local notes for the case).
- **Status bar**: Research Prototype, current mode, model loaded status, object count, FPS only if really measured, Local session. Never random numbers.

## 3D engine — reusable JawScene (R3F)
360° rotation, zoom, pan, OrbitControls, Reset, Front/Back/Left/Right/Top/Bottom, smooth camera transitions, pick by mouse, hover highlight, selection highlight, opacity, hide/show, isolate, show all, canvas resize, touch controls. Ambient + directional + soft fill light. Natural tooth/bone tones, not cartoonish. Orientation gizmo/axes. Center loaded model + auto camera fit. Dispose geometry/materials/textures/Object URLs. Handle missing WebGL and load errors.

## Demo model
Legit licensed model if available, else self-made synthetic geometry with separate teeth & jaws (our choice: procedural synthetic). Label: "Synthetic demonstration anatomy — not patient data." Available offline immediately. Import formats: GLB, GLTF (+ linked resources), STL. OBJ later. Document provenance in docs/ASSET_LICENSES.md. Never present a non-segmented model as AI-segmented.

## Anatomy management
Tree: Upper Jaw, Lower Jaw, Upper Teeth, Lower Teeth, individual teeth, additional structures only if present. Object fields: id, display name, type, visibility, opacity, color, selection, source, optional anatomical id. Functions: show/hide, isolate, reset visibility, opacity slider, color, select from list, select from 3D — synchronized both ways. FDI numbering only for reliably mapped teeth; never auto-assign clinical ids to arbitrary imported meshes.

## Dental chart (in Anatomy tab, demo model)
FDI adult: Upper 18–11 | 21–28, Lower 48–41 | 31–38. Click on chart → highlight in 3D; 3D selection → chart. Missing/unmapped teeth inactive. Absence is NOT a diagnosis.

## Import Center (modal)
Drag & drop, Browse files, supported formats, file list, file size, import status, Cancel, Open. Real local import of supported 3D models; files stay on device. Validate format, size, required resources, parse errors. DICOM / ZIP-with-DICOM: shown as future module "DICOM processing — coming in the next research build." Never fake reconstruction; never show the demo jaw in place of an imported study without an explicit warning; JPG/PNG never become a "3D anatomy".

## AI Studio
Sections: Automatic Segmentation, Tooth Identification, Bone Separation, Quality Assessment, Edge AI. Button "Run Demo Segmentation" → steps: Loading demonstration case → Preparing demonstration objects → Revealing predefined anatomical layers → Demonstration completed. Result: transition from general model to predefined anatomical objects. Must show: "AI demonstration — pre-segmented or synthetic anatomy. No neural network inference is performed." No confidence scores, accuracy, Dice, diagnoses. Abstraction `SegmentationProvider` { getCapabilities, prepareInput, runSegmentation, getProgress, cancel, getResult }; implement `DemoSegmentationProvider`; `MedicalSegmentationProvider` documented only, no fake results.

## DICOM engine (future)
Pipeline: import → metadata validation → study/series grouping → pixel decoding → spatial sorting → volume construction → MPR → volume rendering → AI segmentation → surface reconstruction. Consider StudyInstanceUID, SeriesInstanceUID, ImagePositionPatient, ImageOrientationPatient, PixelSpacing, slice positions, Transfer Syntax, multi-frame, vendor differences, series integrity. Use Cornerstone3D docs. docs/DICOM_INTEGRATION.md with readiness criteria.

## Patient Mode
Simpler than workspace: big model, selected object name, simple anatomical explanations, Rotate, Zoom, Reset View, Show Upper Jaw, Show Lower Jaw, Show All, local demo doctor notes, Back to Workspace. Must work well on phones. No diagnosing chatbot, no treatment advice, no pathology interpretation.

## Export
Screenshot; GLB of local demo model if correct; case notes JSON/TXT. Never modify original files. Never call exports surgically accurate. Surgical 3D print & mm measurements are future.

## Localization
EN (primary), RU, KG. All UI strings in locale files. Language in localStorage. Uncertain Kyrgyz medical terms → list in docs for native/medical review.

## Privacy & security
Runs locally in the browser. No uploads, no third-party analytics, no cloud storage, no generative-AI API calls with files, no registration, no real personal data in demos, no medical files in localStorage, .gitignore for medical data/secrets. "Clear session" available. Proper memory release. UI settings may be stored locally. Visible disclaimer: "Research prototype. Not intended for diagnosis or clinical decision-making." Never claim certification or proven safety.

## Data models
AnatomyObject, JawCase, ViewerState, SegmentationJob — see `src/types/anatomy.ts`. No fake diagnostic data.

## Performance
Smooth rotation, no leaks when switching cases, lazy heavy components, no React re-renders inside the render loop, size limits for big models, clear loading state, cancel heavy ops where possible, recover after import errors. Measure on available hardware and document real results; don't promise fixed speed.

## Responsive
Desktop first (1920×1080, 1440×900, 1280×720). Tablet: collapsible panels, touch. Phone: simplified Patient Mode, fullscreen 3D, bottom control bar, collapsible object tree, gestures. Don't cram the pro workspace into a phone.

## Docs to produce
CLAUDE.md, README.md, docs/PRODUCT_VISION.md, ARCHITECTURE.md, ROADMAP.md (v0.1 Interactive Prototype, v0.2 Medical Image Import, v0.3 DICOM Viewer and MPR, v0.4 Real AI Segmentation, v0.5 Edge AI Research, v0.6 Controlled Pilot), DICOM_INTEGRATION.md, AI_INTEGRATION.md, ASSET_LICENSES.md, RESEARCH_PLAN.md (speed, memory, segmentation accuracy, data compatibility experiments), DEMO_SCRIPT.md (short pitch for an international jury).

## Rules
No pseudocode, no decorative-only buttons, no static image instead of 3D, no invented medical results, no extra infrastructure, no heavy unused deps, no paid APIs, don't hide build errors, don't claim untested features work. If something is infeasible: safe fallback + say so + continue.

## Acceptance criteria
Runs locally; Landing & Dashboard work; Workspace opens; demo 3D model offline; mouse rotate; zoom; camera presets; import user 3D model; select objects; hide; opacity; selection synced with UI; Patient Mode works; languages switch; AI demo clearly labelled; unsupported formats give clear errors; no data sent out; typecheck passes; production build passes; main flows covered by tests; docs match reality.

## Addendum: 2D→3D (founders' decision, v0.2)

"CBCT is very expensive; the platform must be affordable — we must make 3D from 2D." The X-Ray AI
module becomes the core research line, with the same honesty rules:
- Stage 1 (v0.2, in the app, `/xray`): doctor loads a panoramic locally, calibrates guide lines,
  marks each FDI tooth present / missing / implant / crown, adjusts arch width / depth, bone
  height, root length / tilt → parametric 3D jaw generated live. Label: "Estimated 3D from a 2D
  X-ray — not a measured reconstruction." Synthetic sample panoramic (no licensed real X-rays).
- Stage 2 (v0.3): neural detector (ONNX, in-browser, offline, no upload) pre-fills the annotation;
  the doctor reviews.
- Stage 3 (v0.4): 2D→3D shape regression trained on DRRs synthesised from CBCT, evaluated against
  real CBCT in mm.
- 2D can give tooth presence, numbering, implants/crowns, approximate root length / tilt and arch
  proportions; it cannot give bone thickness, canal/nerve position or mm accuracy.
- Positioning: "3D from an ordinary X-ray for understanding and consultation; CBCT for surgery."
  The v0.1 rule "JPG/PNG never become 3D anatomy" still holds for the Import Center: images go to
  `/xray`, where the output is explicitly an estimate.
- Roadmap re-centred accordingly — see docs/ROADMAP.md; details in docs/XRAY_TO_3D.md.
