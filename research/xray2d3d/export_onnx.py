"""Export a trained detector to ONNX in the exact format the web provider expects,
then write public/models/xray/manifest.json.

    python export_onnx.py --ckpt runs/det1/best.pt --out ../../public/models/xray \
        --trained-on "DENTEX train split (n=...)" --license "<licence after review>"

Output contract (see src/engines/xray/neural/manifest.ts):
    input  "input"  float32 [1,3,S,S]  pixel/255, grayscale replicated, letterboxed
    boxes  float32 [N,4]  xyxy normalised to S
    scores float32 [N]
    labels int64   [N]   0-based fdi_index*num_statuses+status_index
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import torch

from common import FDI, INPUT_SIZE, PAD_VALUE, STATUSES
from model import build_detector


class ExportWrapper(torch.nn.Module):
    """Batch-1 tensor in, three flat tensors out; removes the background label offset."""

    def __init__(self, det: torch.nn.Module, size: int) -> None:
        super().__init__()
        self.det = det
        self.size = float(size)

    def forward(self, x: torch.Tensor):
        out = self.det([x[0]])[0]
        boxes = (out["boxes"] / self.size).clamp(0.0, 1.0)
        return boxes, out["scores"], out["labels"] - 1


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ckpt", required=True)
    p.add_argument("--out", default="../../public/models/xray")
    p.add_argument("--name", default="teeth-detector.onnx")
    p.add_argument("--size", type=int, default=INPUT_SIZE)
    p.add_argument("--opset", type=int, default=17)
    p.add_argument("--trained-on", required=True, help="dataset + split description (honest)")
    p.add_argument("--license", required=True, help="licence of the weights after reviewing data licences")
    p.add_argument("--metrics", default=None, help="metrics.json from eval_detector.py")
    p.add_argument("--detects-absence", action="store_true", help="only if trained with 'missing' gap boxes")
    p.add_argument("--score", type=float, default=0.5)
    p.add_argument("--iou", type=float, default=0.5)
    a = p.parse_args()

    ckpt = torch.load(a.ckpt, map_location="cpu")
    det = build_detector(ckpt["backbone"], pretrained=False, size=a.size)
    det.load_state_dict(ckpt["model"])
    det.eval()
    wrapper = ExportWrapper(det, a.size).eval()

    out_dir = Path(a.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    onnx_path = out_dir / a.name
    dummy = torch.rand(1, 3, a.size, a.size)
    torch.onnx.export(
        wrapper,
        (dummy,),
        str(onnx_path),
        input_names=["input"],
        output_names=["boxes", "scores", "labels"],
        dynamic_axes={"boxes": {0: "n"}, "scores": {0: "n"}, "labels": {0: "n"}},
        opset_version=a.opset,
        dynamo=False,
    )

    # Parity check PyTorch vs onnxruntime on the same input.
    import onnxruntime as ort

    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    ob, _os, _ol = sess.run(None, {"input": dummy.numpy()})
    with torch.no_grad():
        tb, _ts, _tl = wrapper(dummy)
    if len(ob) == len(tb) and len(tb) > 0:
        print("max |box diff| torch vs onnx:", float(np.abs(ob - tb.numpy()).max()))
    print(f"onnx detections on random noise: {len(ob)} (expected ~0)")

    metrics = json.loads(Path(a.metrics).read_text()) if a.metrics else {}
    scalar_metrics = {k: v for k, v in metrics.items() if isinstance(v, (int, float))}
    manifest = {
        "schemaVersion": 1,
        "task": "panoramic-tooth-detection",
        "model": a.name,
        "status": "trained",
        "input": {
            "name": "input",
            "size": a.size,
            "mean": [0, 0, 0],  # the torchvision model normalises internally
            "std": [1, 1, 1],
            "crop": "calibration",
            "cropMargin": 0.08,
            "padValue": PAD_VALUE,
        },
        "output": {"boxes": "boxes", "scores": "scores", "labels": "labels", "boxFormat": "xyxy-normalised"},
        "labels": {
            "encoding": "fdi_index*num_statuses+status_index",
            "fdi": FDI,
            "statuses": STATUSES,
            "detectsAbsence": bool(a.detects_absence),
        },
        "thresholds": {"score": a.score, "iou": a.iou},
        "trainedOn": a.trained_on,
        "license": a.license,
        "metrics": scalar_metrics or None,
        "note": "Research model. Suggestions only; not a medical device.",
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")
    print("wrote", onnx_path, "and manifest.json")


if __name__ == "__main__":
    main()
