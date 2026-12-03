# Redesign, round 3 — «Lumen» (2026-12-03)

The owner's verdict after two rounds: "looks too simple, where are the animations, the
smoothness, nothing wow". Screenshots before: [`before/`](before/) (every screen, 1440 and 390).
After: [`after/`](after/).

## Why it looked cheap and flat (audit of `before/`)

1. **No light, no depth.** Every surface was the same graphite with a 1 px border: page, panel,
   card and 3D canvas sat on one plane. Nothing was lit, nothing cast a shadow.
2. **Zero motion.** Routes swapped instantly, blocks appeared all at once, buttons had no press
   feedback, the camera snapped on first open. The only animation in the app was a spinner.
3. **The hero was an empty box.** For the first seconds the landing showed a dark rectangle
   (lazy 3D + hidden X-ray), then a small model in a framed box beside a 40 px headline.
4. **Generic type.** Segoe UI at small sizes, no display size, no tracking, no hierarchy between
   a page title and a card title.
5. **The model looked like plastic.** Bone as bright as enamel, a thin pink line for the gum,
   a flat studio light, a solid background colour — teeth didn't separate from the jaw.
6. **Lists instead of objects.** Home and Cases were rows of text with chevrons; nothing to
   look at, nothing reacting to the pointer.
7. **Loading = text.** "Loading…" with a spinner instead of a calm skeleton.

## What changed

- **Design system v3** (`src/styles/tokens.css`, `src/index.css`): deep graphite with a cold
  light, layered surfaces with top-edge highlights and soft shadows, glass for floating
  overlays, a lit white primary key, bundled Inter Variable, custom easing curves, press /
  hover / focus states on every control, skeletons.
- **Motion primitives** (`src/components/motion`): scroll reveal, word-by-word headline,
  count-up numbers, pointer spotlight, scroll progress, in-view pause for WebGL. Every route
  enters with the same fade-rise. All of it falls back under `prefers-reduced-motion`.
- **3D**: transparent canvas over a CSS light pool with vignette; studio environment from
  local light panels (no HDR download); warm key, cool fill, ice-blue rim; baked contact
  shadow; ambient occlusion on strong GPUs; teeth clearcoat; darker warmer bone and a wider
  gum band. The jaw assembles itself on first view and the camera flies in; preset moves use
  a strong ease-in-out and can be interrupted by grabbing the model.
- **Quality tiers** so a weak laptop without a GPU stays smooth (see CLAUDE.md).
- **Landing**: full-screen hero with the live jaw floating in light, chips, word-by-word
  headline; a sticky scroll story where the synthetic panoramic is scanned, calibrated,
  annotated and then *folds back into the template arch* before the estimated 3D takes its
  place (with the honesty label); count-up facts; a bento of live mini-visuals; honest
  can / cannot cards; audience cards with product shots; an animated roadmap.
- **App screens**: glass header with a sliding indicator, skeleton loader, home with a live
  3D card, case cards with previews, Settings → graphics quality, X-ray stepper with a progress
  line and step transitions, glass patient mode, cinematic Present.

Scripts: `scripts/shots.mjs` (all screens), `scripts/shot1.mjs`, `scripts/shotscroll.mjs`,
`scripts/landing-renders.mjs` (landing images from the running dev server).

## Speed check (2026-12-03)

`node scripts/fps.mjs` on the reference laptop (AMD Radeon integrated graphics, no discrete
GPU, the owner's class of machine), dev build, 1440×900: landing, workspace and patient mode
hold **60 fps on every tier** (auto picks *medium* there; *high* with ambient occlusion also
holds 60 fps after switching N8AO to its performance preset — the default preset ran at 2 fps).
On a software renderer (SwiftShader, i.e. no GPU at all) the app picks *low*: no intro
animation, no post effects, no endless decorative motion, opaque canvas.
The unit test "builds fast enough for live sliders" (estimate rebuild) still passes.

Recording of the landing (live site, real GPU): [`landing.mp4`](landing.mp4), [`landing.gif`](landing.gif).
`after/` screenshots are taken from https://jawview.vercel.app after the deploy.
