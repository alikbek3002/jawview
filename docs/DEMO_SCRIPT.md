# Demo script — 3–4 minutes for the jury

**Theme: "3D from an ordinary X-ray."**

Setup: Chrome, 1920×1080, app running locally (`npm run dev` or `npm run preview`), language EN,
Wi-Fi may be switched off to show offline work. Open tabs: `/` and `/xray`. Phone (or browser
device mode 390×844) for Patient Mode. Use only the **synthetic sample panoramic** — we have no
licensed real X-rays and do not show patient images.

| Time | Say | Do on screen |
|---|---|---|
| 0:00–0:20 | **Hook.** "A dentist explains your treatment with this" — a flat panoramic — "and asks you to imagine it in 3D. What if the same ordinary X-ray became a 3D jaw you can turn in your hand?" | Landing hero, rotate the live 3D jaw. |
| 0:20–0:50 | **Problem.** "True 3D needs CBCT. It is costly, many clinics don't have a scanner, and patients pay for every scan. A panoramic X-ray is taken almost everywhere. So we ask: how much useful 3D can we get from 2D — cheaply, in a browser?" | Scroll to "From an ordinary X-ray to 3D": the three-panel diagram. |
| 0:50–2:10 | **Live demo.** "Here is a synthetic panoramic — we generate it ourselves. I set the guide lines… mark tooth 36 as missing, 46 as an implant… lengthen this root, tilt this one… widen the arch. The 3D jaw follows every change, live, and nothing leaves this laptop." | Click **Try with a sample X-ray** → `/xray`. Load sample → calibrate → annotate 36 missing, 46 implant → root/tilt sliders → arch width. Open in workspace, rotate, isolate a tooth. |
| 2:10–2:35 | **Honesty slide.** "This is an *estimate*, and it says so on every screen. 2D gives which teeth are there, implants and crowns, roughly the roots and the arch. It cannot give bone thickness, the nerve canal or millimetres. For surgery and implants, CBCT stays necessary. Our line: 3D from an ordinary X-ray for understanding and consultation; CBCT for surgery." | Point at the label on the model and at the can / cannot lists on the landing. |
| 2:35–3:00 | **Patient view.** "The patient sees the same model on a phone, in plain language." | Phone / 390×844: Patient Mode with the estimated case; switch RU, KG. |
| 3:00–3:35 | **Research plan.** "Next: a neural detector that fills the annotation for the doctor — it runs in the browser, offline; the plumbing is built, the model isn't trained yet. Then 2D→3D learning from training pairs we synthesise from CBCT, measured against real CBCT in millimetres. Then a pilot with clinics. We measure before we claim." | Dashboard: System Status "Neural model: not installed". Roadmap block on the landing. |
| 3:35–4:00 | **Ask.** "We need three things: licensed, consented panoramic + CBCT pairs, two or three partner clinics for the pilot, and support to train and validate the models. JawView — 3D from an ordinary X-ray, accessible to everyone. Thank you." | Back to the landing hero. |

## Do not say

- Any accuracy, mAP or mm figure; "clinically validated", "certified", "diagnoses"; customer or
  partner names; invented prices or market sizes.
- "Reconstruction from X-ray", "replaces CBCT", "suitable for surgery / implant planning".
- That the sample panoramic or the demo jaw is a real patient, or that a neural model ran.

## Likely jury questions

- *"Isn't one X-ray too little for 3D?"* — Yes for measured anatomy. That is why the output is a
  parametric estimate constrained by a population template and the doctor's input, labelled as
  such, and why we validate against CBCT before claiming anything.
- *"Where will the data come from?"* — Public datasets with licence check (DENTEX, Tufts Dental
  Database) for detection; CBCT sets for DRR synthesis; local data only with ethics approval.
- *"Why the browser?"* — No installation, no upload, works on a clinic PC; models run via ONNX.

## Fallbacks

- No WebGL on the jury machine → the app shows a clear message; switch to the backup laptop.
- `/xray` fails → open the demo case in the workspace and show the landing diagram.
