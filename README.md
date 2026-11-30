# JawView

**Advanced medical imaging. Accessible to everyone.**

JawView turns dental and maxillofacial 3D data into interactive anatomy that runs in an
ordinary web browser — no installation, no powerful workstation, no uploads.
Built by **Aalam Team** (Bishkek, Kyrgyzstan).

**Core direction: 3D from an ordinary X-ray.** CBCT is costly and not available everywhere;
a panoramic X-ray is. JawView turns a 2D panoramic into an *estimated*, personalised 3D jaw —
for understanding and consultation. CBCT remains necessary for surgery and implant planning.
See [docs/XRAY_TO_3D.md](docs/XRAY_TO_3D.md).

> **Status: v0.2 research build — X-ray → estimated 3D (manual annotation).**
> Research prototype. Not intended for diagnosis or clinical decision-making.
> JawView is not a medical device and has not been clinically validated or certified.

## X-ray → estimated 3D (v0.2, `/xray`)

- Load a panoramic X-ray from the device (kept in memory only, never uploaded or stored) or the
  **synthetic sample panoramic** we generate ourselves (we have no licensed real X-rays).
- Calibrate guide lines; mark each FDI tooth present / missing / implant / crown; adjust root
  length and tilt, arch width / depth and bone height.
- A parametric 3D jaw updates live and opens in the workspace and Patient Mode, always labelled
  **"Estimated 3D from a 2D X-ray — not a measured reconstruction."**
- Neural detection plumbing (`NeuralOnnxProvider`, onnxruntime-web, model manifest in
  `public/models/xray/manifest.json`, Python research in `research/xray2d3d/`) — **no trained
  model is shipped**; the app reports "Neural model: not installed".
- 2D can give tooth presence, numbering, implants/crowns, approximate roots and arch
  proportions. It cannot give bone thickness, the nerve canal position or mm accuracy.

## What v0.1 added

- **Interactive 3D engine** (Three.js / React Three Fiber): rotate, zoom, pan, camera presets
  (front / back / left / right / top / bottom), reset, smooth transitions, hover and selection
  highlight, touch controls, orientation axes, auto-fit.
- **Synthetic demo anatomy** generated procedurally in code: upper and lower jaw plus 32
  individually selectable teeth with FDI numbers. Works offline. Labelled as
  *synthetic demonstration anatomy — not patient data*.
- **Anatomy management**: object tree, show / hide, isolate, show all, opacity and colour,
  selection synchronised between the 3D view, the tree and the dental chart.
- **FDI dental chart** (adult, 18–28 / 48–38) linked to the 3D model.
- **Local import** of GLB, GLTF (+ linked resources) and STL. Files are parsed in the browser
  and never leave the device. DICOM/ZIP are recognised and reported as a future module;
  images (JPG/PNG) are rejected with a clear explanation.
- **AI Studio (demonstration)**: a `SegmentationProvider` abstraction with a
  `DemoSegmentationProvider` that reveals *predefined* anatomical layers.
  **No neural network inference is performed in v0.1.**
- **Patient Mode**: simplified, phone-friendly view with plain-language explanations.
- **Case notes** (local, in-memory), **export** of screenshot, GLB of the demo model and notes.
- **Languages**: English, Russian, Kyrgyz.
- Demo cases JV-DEMO-001…003 are synthetic view presets, not patient records.

## Known limitations

- X-ray-based 3D is an estimate from a population template plus the doctor's annotation —
  not measured anatomy; no accuracy has been measured yet (protocol in
  [docs/RESEARCH_PLAN.md](docs/RESEARCH_PLAN.md)).
- No trained neural model (tooth detection planned v0.3; 2D→3D shape research v0.4).
- No DICOM loading, no 2D slices from real data, no MPR (CBCT viewer planned v0.5, for validation).
- No real AI segmentation of CBCT; the AI Studio is a demonstration.
- No measurements: disabled until scale and geometric accuracy are verified.
- Imported meshes are generic objects; JawView does not assign tooth numbers to them.
- Notes and imported models live only in the current browser session.
- Performance numbers are not yet published — see [docs/PERFORMANCE.md](docs/PERFORMANCE.md).
- Kyrgyz medical terminology awaits native-speaker and clinical review
  ([docs/KG_TERMS_REVIEW.md](docs/KG_TERMS_REVIEW.md)).

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev            # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run typecheck` | strict TypeScript check |
| `npm run lint` | oxlint |
| `npm run build` | typecheck + production build into `dist/` |
| `npm run preview` | serve the production build |
| `npm test` | unit tests (Vitest) |
| `npm run test:e2e` | end-to-end tests (Playwright; run `npx playwright install chromium` once) |
| `npm run desktop:dev` | desktop app (Electron) on top of the Vite dev server, hot reload |
| `npm run desktop` | build and run the desktop app locally |
| `npm run dist:win` | Windows installer + portable exe into `release/` |

## Desktop app (Windows)

JawView ships as a regular Windows program built from the same code as the web version
(Electron 45, `electron/`). `npm run dist:win` produces:

- `release/JawView-Setup-<version>.exe` — installer (choose folder, desktop + Start menu shortcuts);
- `release/JawView-<version>-portable.exe` — runs without installation (e.g. from a USB stick).

How it differs from the browser version:

- starts on the Dashboard; the presentation page moved to `/about`;
- the UI is served from inside the app over the `app://jawview/` protocol, not from a website;
- **no network at all**: every http(s)/ws request from the window is cancelled in the main
  process, plus a strict CSP — X-rays and models never leave the computer;
- camera, microphone, location and other permissions are denied; DevTools only in `desktop:dev`;
- cross-origin isolation is on, so the neural model (ONNX) can use several CPU threads;
- window size/position is remembered in `%APPDATA%/JawView/window-state.json` (nothing else is stored).

Installers are ~110–125 MB and are not committed (`release/` is git-ignored); hand them out
separately. They are not code-signed yet, so Windows SmartScreen shows "unknown publisher" —
click "More info → Run anyway". A code-signing certificate is needed before giving it to clinics.

## Routes

`/` landing (desktop: redirects to `/dashboard`) · `/about` landing · `/dashboard` · `/xray` (X-ray → estimated 3D) · `/workspace` · `/cases` ·
`/patient` · `/settings`

## Privacy

All processing happens locally (in the browser or in the desktop app, which additionally blocks all network access). No uploads, no analytics, no cloud storage,
no registration, no third-party AI APIs. Only UI preferences (language) are stored in
localStorage. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#privacy-boundaries).

## Documentation

- [X-ray → estimated 3D](docs/XRAY_TO_3D.md) — method, limits, evaluation, honest claims
- [Product vision](docs/PRODUCT_VISION.md) · [Roadmap](docs/ROADMAP.md) · [Architecture](docs/ARCHITECTURE.md)
- [DICOM integration plan](docs/DICOM_INTEGRATION.md) · [AI integration plan](docs/AI_INTEGRATION.md)
- [Research plan](docs/RESEARCH_PLAN.md) · [Performance](docs/PERFORMANCE.md)
- [Asset and library licenses](docs/ASSET_LICENSES.md) · [Demo script](docs/DEMO_SCRIPT.md)
- [Contributor notes](CLAUDE.md)

## Disclaimer

JawView is a research prototype. It is not intended for diagnosis, treatment planning or any
clinical decision-making. All demo anatomy and the sample panoramic are synthetic.
X-ray-based 3D is an estimate, not a reconstruction, and does not replace CBCT. Nothing in this repository is a
claim of clinical accuracy, safety or regulatory approval.

© Aalam Team. Third-party libraries are used under their own licenses (see
[docs/ASSET_LICENSES.md](docs/ASSET_LICENSES.md)).
