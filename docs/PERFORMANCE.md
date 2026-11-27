# Performance

**Status: results to be measured.** No numbers below are estimates; empty cells mean "not
measured yet". The status bar shows FPS only from the real in-scene frame counter.

## Methodology

- Build: `npm run build && npm run preview` (production build), Chrome stable, extensions off.
- Each measurement: 5 runs, report median (and min–max); cold = new tab with cache disabled.
- **Time to first frame** — navigation start → first rendered WebGL frame of the jaw
  (Performance panel, `performance.now()` mark from JawScene's first `useFrame`).
- **Frame time during rotation** — 10 s scripted orbit; median and 95th-percentile frame time.
- **Import parse time** — file selected → `loadImportedCase` called.
- **Memory** — JS heap after GC (`performance.memory` / DevTools Memory) idle, after load,
  and after 20 load/unload cycles (leak check).
- **Bundle size** — gzip size of `dist/assets/*.js` from the build output.

## Test hardware

| Id | Device | CPU | GPU | RAM | OS / browser |
|---|---|---|---|---|---|
| H1 | | | | | |
| H2 | | | | | |
| H3 (phone) | | | | | |

## Results

| Scenario | Metric | H1 | H2 | H3 | Notes |
|---|---|---|---|---|---|
| Landing hero, demo jaw | time to first frame | to be measured | | | |
| Workspace, demo jaw | frame time median / p95 | to be measured | | | |
| Import STL 100k tris | parse time | to be measured | | | |
| Import STL 1M tris | parse time / frame time | to be measured | | | |
| Import GLB 5M tris | parse time / frame time | to be measured | | | |
| 20× load/unload | heap delta after GC | to be measured | | | |
| Patient mode (phone) | frame time median | to be measured | | | |
| Production bundle | JS gzip total | to be measured | — | — | |
