# Asset and library licenses

## 3D assets

| Asset | Origin | Author | License |
|---|---|---|---|
| Synthetic demo jaw (upper/lower jaw, 32 teeth) | Generated procedurally at runtime by `src/engines/geometry/syntheticJaw.ts` from parameters in code. No scanned, downloaded or patient-derived geometry. | Aalam Team | Project's own code |

- **No third-party 3D models, medical models or medical images are used or bundled.**
- The demo anatomy is a stylised approximation, not an anatomically accurate or
  patient-derived model, and is labelled "Synthetic demonstration anatomy — not patient data."
- User-imported files stay on the user's device and are not part of the project.

## Fonts and icons

- Fonts: system font stack (Inter is used if already installed on the system). No font files
  are bundled or loaded from external CDNs.
- Icons: `lucide-react` (ISC), see below.

## Runtime libraries

Versions and licences read from `node_modules/<pkg>/package.json` on 2026-11-27.

| Package | Version | License |
|---|---|---|
| react | 19.3.1 | MIT |
| react-dom | 19.3.1 | MIT |
| three | 0.187.0 | MIT |
| @react-three/fiber | 9.8.2 | MIT |
| @react-three/drei | 10.7.9 | MIT |
| zustand | 5.1.0 | MIT |
| react-router-dom | 7.18.7 | MIT |
| lucide-react | 1.82.0 | ISC |
| i18next | 27.2.9 | MIT |
| react-i18next | 18.0.3 | MIT |

## Build and test tools (not shipped to users)

| Package | Version | License |
|---|---|---|
| tailwindcss | 4.3.5 | MIT |
| vite | 8.4.0 | MIT |
| vitest | 5.1.2 | MIT |
| @playwright/test | 1.65.1 | Apache-2.0 |

Transitive dependencies follow their own licences; run `npx license-checker --summary` (or an
equivalent) before any distribution beyond the research prototype.

## Future components (not used yet)

Cornerstone3D (MIT), VTK.js (BSD-3-Clause), ONNX Runtime (MIT), nnU-Net (Apache-2.0),
DentalSegmentator (weights and data: **licence to be verified before use**). Public datasets:
see [DICOM_INTEGRATION.md](DICOM_INTEGRATION.md#candidate-test-datasets) — each requires its own
licence check. Licences listed here for future components are to be re-verified at adoption time.
