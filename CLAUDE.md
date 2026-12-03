# JawView — notes for Claude Code and contributors

JawView is a browser-only **research prototype** (v0.2) by Aalam Team (Bishkek, Kyrgyzstan)
for exploring dental / maxillofacial anatomy in interactive 3D. It is **not a medical device**,
does not diagnose, and does not produce or reconstruct medical images.

**Core direction since v0.2: 2D X-ray → estimated personalised 3D** (CBCT is costly; a
panoramic is everywhere). Method, limits and the "we say / we never say" list:
[docs/XRAY_TO_3D.md](docs/XRAY_TO_3D.md).

The full product brief is [docs/SPEC.md](docs/SPEC.md). Read it before changing behaviour.

## Commands

```bash
npm install
npm run dev          # Vite dev server (http://localhost:5173)
npm run typecheck    # tsc -b, strict
npm run lint         # oxlint src
npm run build        # typecheck + production build
npm test             # Vitest unit tests (tests/unit)
npm run test:e2e     # Playwright (starts Vite on :5180 itself)
npx playwright install chromium   # once per machine
```

Open the dev server via `localhost`, not `127.0.0.1`.

## Web deployment (Vercel)

Public address: <https://jawview.vercel.app> (Vercel project `jawview`, **no git integration** —
a push does not deploy). Deploy by hand from a checkout of `main`:

```bash
vercel link --yes --project jawview   # once per checkout
vercel deploy --prod --yes
```

`vercel.json` rewrites every path except `/assets/` and `/models/` to `index.html` (SPA routes;
a missing model or chunk must stay a 404, never HTML). `.vercelignore` limits the upload to what
the web build needs. `vercel link` may append `.env*` to `.gitignore` — do not commit that line.

## Stack

React 19 + TypeScript (strict) + Vite 8 + Tailwind 4 · three 0.187 + @react-three/fiber 9 +
@react-three/drei 10 · zustand 5 · react-router 7 · i18next / react-i18next · lucide-react ·
Vitest 5 + Playwright · onnxruntime-web (v0.2, X-ray neural provider only, lazy-loaded).
Do **not** add Cornerstone3D, VTK.js or any backend — documented as future work only.
Python research code (training, DRR synthesis, ONNX export) lives in `research/xray2d3d/`
and is not part of the web build.

## Architecture rules

Layers are separated; a lower layer never imports a higher one.

| Layer | Folder | May contain |
|---|---|---|
| Types | `src/types/` | domain contracts (`AnatomyObject`, `JawCase`, `SegmentationJob`) |
| Data | `src/data/` | synthetic demo anatomy and demo case presets |
| State | `src/stores/` | zustand stores — plain serialisable data only |
| Engines | `src/engines/geometry`, `imaging`, `segmentation` | file parsing, procedural geometry, AI providers — no React |
| Services | `src/services/sceneRegistry.ts` | live Three.js objects (GPU resources) |
| Features | `src/features/*` | one folder per feature (viewer3d, anatomy, dental-chart, import-center, ai-studio, case-notes, export, patient-mode, workspace) |
| Pages | `src/pages/*` | route composition only |

- **X-ray module:** `src/types/xray.ts` (contracts) · `src/engines/xray/` (calibration,
  synthetic panoramic, `ManualEstimationProvider`, `NeuralOnnxProvider`) ·
  `src/services/xraySession.ts` (decoded image, memory only) · `src/features/xray-to-3d/`
  (UI + editor store) · `src/pages/XrayPage` (`/xray`). Flow: image → `xraySession` →
  calibration / annotation → `JawEstimateParams` → `caseStore.loadEstimatedCase` /
  `updateEstimate` → parametric geometry in `engines/geometry/syntheticJaw.ts`.
- **GPU objects never go into React or zustand state.** Meshes, materials, textures, renderer,
  scene and camera live in `sceneRegistry`. Stores hold ids, visibility, opacity, colour.
- `caseStore` is the single source of truth for anatomy state; the 3D scene, tree, dental
  chart, properties panel and patient mode all read/write it. Selection is synced both ways.
- Camera moves are **requests** (`viewerStore.requestCameraPreset`) with an incrementing
  nonce, so pressing the same preset twice still animates.
- No React state updates inside `useFrame`. FPS is shown only when actually measured.
- Dispose geometry, materials, textures and Object URLs when a case is replaced.
- Heavy routes/components are lazy-loaded (`src/app/routes.ts`); buttons into a heavy route use
  `useGo()` (spinner until the chunk is loaded), chunks are prefetched when idle.
- Do not keep a full-size WebGL canvas running under an opaque overlay: in headless Chromium
  (SwiftShader) it stopped producing frames once uncovered. Unmount the scene instead.
- The "Estimated 3D" chip is drawn by `JawScene` itself for every `xray-estimate` view; it has
  no off switch on purpose.
- Workspace chrome: top bar = case (renamable for an estimate) · "Edit the annotation" · "Show the
  patient" · Export · "More" (import, demo cases, side panel, grid, CT demo, settings, clear
  session). Under it a view bar in words: what to show · Front / Side / Top / Reset · Roots ·
  Changes from the X-ray · Present. No icon-only toolbar. The CT segmentation demo is research and
  is not a sidebar tab.
- **Look (v3 «Lumen», 2026-12):** deep graphite lit by one cold light; layered surfaces
  (stage → panel → raised card → glass) with a hairline highlight on the top edge; one accent
  (ice blue) for focus, glow and the 3D rim light; three data colours for tooth statuses — all in
  `src/styles/tokens.css`. Type: bundled Inter Variable (optical sizes). Controls use the shared
  classes in `src/index.css` (`btn`, `btn-primary` = lit white key, `btn-accent`, `btn-glass`,
  `btn-ghost`, `seg`, `field`, `card`, `card-interactive`, `glass`, `eyebrow`, `skeleton`).
  No text under 12 px, no mono type for UI. Honesty labels stay calm glass plaques, never banners.
- **Motion:** custom curves only (`--jv-ease-out`, `--jv-ease-in-out`), UI ≤ 300 ms, press =
  scale(0.97), hover only under `(hover: hover)`, transform/opacity only. Primitives in
  `src/components/motion` (`Reveal`, `SplitWords`, `CountUp`, `spotlight`, `useScrollProgress`,
  `useInView`). Never put `Reveal`/`data-reveal` on an element that also has hover transforms —
  wrap it (unlayered reveal rules would override the hover). Every animation has a
  `prefers-reduced-motion` fallback. Routes enter through `.jv-page` (App `PageFrame`).
- **Graphics quality** (`src/stores/qualityStore.ts`): tier high / medium / low from the GPU
  (SwiftShader/llvmpipe → low, integrated → medium, discrete/Apple → high), user choice in
  Settings, `?quality=` override for tests and renders; the scene steps down by itself on slow
  frames (drei `PerformanceMonitor`, auto only). High = N8AO ambient occlusion (lazy chunk),
  medium = baked contact shadow, low = gradient blob, 1× pixels, no glass blur (`html.jv-lite`).
  e2e runs on SwiftShader, i.e. the low tier. The WebGL canvas is transparent — the stage
  (light pool + vignette) is CSS (`.jv-stage`).
- **3D intro:** the first generated model in a scene assembles itself (jaws close, teeth
  erupt) and the camera flies in (`Intro.tsx`, `CameraRig intro`); never on estimate rebuilds,
  never with reduced motion; grabbing the model cancels any camera move.

## i18n

EN (primary), RU, KG. The language follows the system (Electron passes the OS language via
preload; the browser uses `navigator.languages`): ru → RU, ky → KG, else EN. It is changed only
in Settings (remembered in localStorage) — no language switch in headers. **Every UI string goes
through i18next.** Each feature owns one
namespace file per language: `src/i18n/locales/{en,ru,kg}/<feature>.json`; the file name is
the top-level key (`t('workspace.topbar.import')`). Add a key to all three files at once —
`tests/unit/i18n.test.ts` fails otherwise. Uncertain Kyrgyz medical terms go into
[docs/KG_TERMS_REVIEW.md](docs/KG_TERMS_REVIEW.md).

## Medical and honesty constraints (non-negotiable)

- **Never present demo / synthetic data as real medical results.** The demo jaw is procedural
  geometry generated in code and is labelled "Synthetic demonstration anatomy — not patient data."
- The AI Studio runs a **demonstration** (`DemoSegmentationProvider`) that reveals predefined
  objects. It must say that no neural network inference is performed. No confidence scores,
  Dice, accuracy figures or diagnoses anywhere.
- FDI numbers only on teeth we generate ourselves. Imported meshes are generic `mesh` objects
  without clinical ids.
- Missing teeth on the chart are "not mapped", never a diagnosis.
- DICOM / ZIP imports show "coming in the next research build" — never fake a reconstruction.
  JPG/PNG never become 3D anatomy.
- No measurements in mm until scale and geometric accuracy are verified.
- **Estimated 3D from X-ray:** every view of an `xray-estimate` case shows "Estimated 3D from a
  2D X-ray — not a measured reconstruction." Never call it a reconstruction, never say it
  replaces CBCT or is fit for surgery / implant planning, no mm measurements on it.
- X-ray images stay in memory (`xraySession`): never in localStorage/IndexedDB, never uploaded.
  The sample panoramic is synthetic and labelled so; do not add real X-rays to the repo.
- Neural suggestions carry `origin: 'model'` and need doctor review; detector scores are never
  shown as accuracy. If the manifest says `not-trained` or weights are missing, the UI says
  "not installed" — never fall back to a fake detection.
- Never claim certification, clinical validation, proven safety, customers, partners or
  accuracy numbers. Visible disclaimer: "Research prototype. Not intended for diagnosis or
  clinical decision-making."

## Privacy rules

- Everything runs locally in the browser. Files are read with the File API and never uploaded.
- No analytics, no third-party requests, no cloud storage, no LLM/AI API calls with user files.
- localStorage holds UI preferences only (language). Never medical files or notes content.
- `.gitignore` blocks DICOM/NIfTI/NRRD, `private/`, `patient-data/`, archives and `.env`.
  Do not commit real patient data, even anonymised.
- An e2e test asserts that the import flow makes no requests to non-localhost origins.

## Dev standards

- TypeScript strict, no `any` in `src/` except at well-commented boundaries.
- No decorative buttons: a control either works or is disabled with an explanation tooltip.
- Do not hide build or type errors; do not claim a feature works without running it.
- New dependencies need a reason and an entry in [docs/ASSET_LICENSES.md](docs/ASSET_LICENSES.md).
- Stable `data-testid`s are part of the e2e contract (see `tests/e2e/main.spec.ts`).
- e2e runs on SwiftShader (the *low* graphics tier, 1–5 fps) and warms the dev server first
  (`tests/e2e/global-setup.ts`). Transient UI a test checks (toasts) must stay ≥ 5 s; heavy
  first-screen code goes into lazy chunks, or the first test times out on a busy machine.
- Dev builds expose `window.__jawview = { caseStore, viewerStore }` for tests and debugging.

## Docs map

README · [XRAY_TO_3D](docs/XRAY_TO_3D.md) · [PRODUCT_VISION](docs/PRODUCT_VISION.md) · [ARCHITECTURE](docs/ARCHITECTURE.md) ·
[ROADMAP](docs/ROADMAP.md) · [DICOM_INTEGRATION](docs/DICOM_INTEGRATION.md) ·
[AI_INTEGRATION](docs/AI_INTEGRATION.md) · [ASSET_LICENSES](docs/ASSET_LICENSES.md) ·
[RESEARCH_PLAN](docs/RESEARCH_PLAN.md) · [PERFORMANCE](docs/PERFORMANCE.md) ·
[DEMO_SCRIPT](docs/DEMO_SCRIPT.md) · [KG_TERMS_REVIEW](docs/KG_TERMS_REVIEW.md) ·
[redesign](docs/redesign/README.md) ([week 1](docs/redesign/week1.md), [week 2](docs/redesign/week2.md), [round 3 «Lumen»](docs/redesign/wow/README.md))
