# JawView

**Advanced medical imaging. Accessible to everyone.**

JawView turns dental and maxillofacial 3D data into interactive anatomy that runs in an
ordinary web browser — no installation, no powerful workstation, no uploads.
Built by **Aalam Team** (Bishkek, Kyrgyzstan).

> **Status: v0.1 — Interactive Research Prototype.**
> Research prototype. Not intended for diagnosis or clinical decision-making.
> JawView is not a medical device and has not been clinically validated or certified.

## What v0.1 does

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

- No DICOM loading, no 2D slices from real data, no MPR, no volume rendering (planned v0.2–v0.3).
- No real AI segmentation (planned v0.4); no edge-AI benchmarks yet (v0.5).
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

## Routes

`/` landing · `/dashboard` · `/workspace` · `/cases` · `/patient` · `/settings`

## Privacy

All processing happens locally in the browser. No uploads, no analytics, no cloud storage,
no registration, no third-party AI APIs. Only UI preferences (language) are stored in
localStorage. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#privacy-boundaries).

## Documentation

- [Product vision](docs/PRODUCT_VISION.md) · [Roadmap](docs/ROADMAP.md) · [Architecture](docs/ARCHITECTURE.md)
- [DICOM integration plan](docs/DICOM_INTEGRATION.md) · [AI integration plan](docs/AI_INTEGRATION.md)
- [Research plan](docs/RESEARCH_PLAN.md) · [Performance](docs/PERFORMANCE.md)
- [Asset and library licenses](docs/ASSET_LICENSES.md) · [Demo script](docs/DEMO_SCRIPT.md)
- [Contributor notes](CLAUDE.md)

## Disclaimer

JawView is a research prototype. It is not intended for diagnosis, treatment planning or any
clinical decision-making. All demo anatomy is synthetic. Nothing in this repository is a
claim of clinical accuracy, safety or regulatory approval.

© Aalam Team. Third-party libraries are used under their own licenses (see
[docs/ASSET_LICENSES.md](docs/ASSET_LICENSES.md)).
