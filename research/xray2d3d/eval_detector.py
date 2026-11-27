"""mAP@0.5 per FDI tooth on a held-out split, with an honest report template.

    python eval_detector.py --ckpt runs/det1/best.pt --images data/dentex/xrays --json data/dentex/val.json

Evaluates the same letterboxed inputs the browser sees. Writes metrics.json + report.md
next to the checkpoint.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import torch
from torch.utils.data import DataLoader
from torchvision.ops import box_iou
from tqdm import tqdm

from common import FDI, STATUSES, decode_label
from datasets.dentex import DentexDetection, collate
from model import build_detector


def average_precision(scores: list[float], matched: list[bool], n_gt: int) -> float:
    """VOC-style all-point interpolated AP."""
    if n_gt == 0:
        return float("nan")
    order = np.argsort(-np.asarray(scores))
    tp = np.asarray(matched, dtype=float)[order]
    ctp, cfp = np.cumsum(tp), np.cumsum(1 - tp)
    rec = ctp / n_gt
    prec = ctp / np.maximum(ctp + cfp, 1e-9)
    mrec = np.concatenate([[0.0], rec, [1.0]])
    mpre = np.concatenate([[0.0], prec, [0.0]])
    for i in range(len(mpre) - 2, -1, -1):
        mpre[i] = max(mpre[i], mpre[i + 1])
    idx = np.where(mrec[1:] != mrec[:-1])[0]
    return float(np.sum((mrec[idx + 1] - mrec[idx]) * mpre[idx + 1]))


REPORT = """# Detector evaluation (research, NOT clinical validation)

- Split: `{split}` ({n} images).
- mAP@0.5 over FDI classes: **{map50:.3f}**
- Status accuracy on matched boxes ({statuses}): {status_acc:.3f}

State these limitations next to any number above: single public dataset; no external clinic;
no Kyrgyz population sample; panoramic magnification differs between devices; status labels
(implant/crown) may be sparse or come from our own annotation. These numbers do NOT describe
diagnostic performance.

| FDI | AP@0.5 | GT boxes |
|---|---|---|
{rows}
"""


@torch.no_grad()
def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ckpt", required=True)
    p.add_argument("--images", required=True)
    p.add_argument("--json", required=True)
    p.add_argument("--iou", type=float, default=0.5)
    p.add_argument("--out", default=None)
    a = p.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ckpt = torch.load(a.ckpt, map_location="cpu")
    model = build_detector(ckpt["backbone"], pretrained=False)
    model.load_state_dict(ckpt["model"])
    model.to(device).eval()
    ds = DentexDetection(a.images, a.json, train=False)
    loader = DataLoader(ds, 2, collate_fn=collate)

    scores: dict[int, list[float]] = {f: [] for f in FDI}
    matched: dict[int, list[bool]] = {f: [] for f in FDI}
    n_gt: dict[int, int] = {f: 0 for f in FDI}
    status_ok = status_n = 0
    for images, targets in tqdm(loader):
        outs = model([i.to(device) for i in images])
        for out, t in zip(outs, targets):
            gt = [decode_label(int(l) - 1) for l in t["labels"]]
            pr = [decode_label(int(l) - 1) for l in out["labels"].cpu()]
            pb, ps = out["boxes"].cpu(), out["scores"].cpu()
            for f in FDI:
                gi = [i for i, g in enumerate(gt) if g[0] == f]
                n_gt[f] += len(gi)
                used: set[int] = set()
                for j in sorted((i for i, q in enumerate(pr) if q[0] == f), key=lambda k: -float(ps[k])):
                    ok = False
                    if gi:
                        ious = box_iou(pb[j : j + 1], t["boxes"][gi])[0]
                        k = int(ious.argmax())
                        if float(ious[k]) >= a.iou and gi[k] not in used:
                            used.add(gi[k])
                            ok = True
                            status_n += 1
                            status_ok += int(pr[j][1] == gt[gi[k]][1])
                    scores[f].append(float(ps[j]))
                    matched[f].append(ok)

    ap = {f: average_precision(scores[f], matched[f], n_gt[f]) for f in FDI}
    valid = [v for v in ap.values() if not np.isnan(v)]
    metrics = {
        "mAP50_fdi": float(np.mean(valid)) if valid else float("nan"),
        "status_accuracy_on_matched": status_ok / status_n if status_n else float("nan"),
        "n_images": len(ds),
    }
    out_dir = Path(a.out or Path(a.ckpt).parent)
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "metrics.json").write_text(
        json.dumps({**metrics, "ap50_per_fdi": {str(k): v for k, v in ap.items()}}, indent=2)
    )
    rows = "\n".join(f"| {f} | {ap[f]:.3f} | {n_gt[f]} |" for f in FDI)
    (out_dir / "report.md").write_text(
        REPORT.format(
            split=a.json,
            n=len(ds),
            map50=metrics["mAP50_fdi"],
            statuses="/".join(STATUSES),
            status_acc=metrics["status_accuracy_on_matched"],
            rows=rows,
        ),
        encoding="utf8",
    )
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
