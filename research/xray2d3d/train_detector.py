"""Train the panoramic tooth detector (Stage 2).

    python train_detector.py --images data/dentex/xrays --train-json data/dentex/train.json \
        --val-json data/dentex/val.json --out runs/det1 --epochs 40

No patient data in git: keep data/ and runs/ outside version control (.gitignore).
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import torch
from torch.utils.data import DataLoader
from tqdm import tqdm

from datasets.dentex import DentexDetection, collate
from model import build_detector


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--images", required=True)
    p.add_argument("--train-json", required=True)
    p.add_argument("--val-json", required=True)
    p.add_argument("--status-overrides", default=None, help="JSON {file: {fdi: status}} from our clinicians")
    p.add_argument("--out", default="runs/detector")
    p.add_argument("--backbone", choices=["mobilenet", "resnet50"], default="mobilenet")
    p.add_argument("--epochs", type=int, default=40)
    p.add_argument("--batch", type=int, default=4)
    p.add_argument("--lr", type=float, default=0.01)
    p.add_argument("--workers", type=int, default=4)
    p.add_argument("--seed", type=int, default=0)
    return p.parse_args()


@torch.no_grad()
def val_loss(model: torch.nn.Module, loader: DataLoader, device: torch.device) -> float:
    """Detection models only return losses in train mode; BN is frozen in torchvision detectors."""
    model.train()
    total, n = 0.0, 0
    for images, targets in loader:
        images = [i.to(device) for i in images]
        targets = [{k: v.to(device) for k, v in t.items()} for t in targets]
        total += float(sum(model(images, targets).values()))
        n += 1
    return total / max(1, n)


def main() -> None:
    a = parse_args()
    torch.manual_seed(a.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    train_ds = DentexDetection(a.images, a.train_json, train=True, status_overrides=a.status_overrides)
    val_ds = DentexDetection(a.images, a.val_json, train=False, status_overrides=a.status_overrides)
    tl = DataLoader(train_ds, a.batch, shuffle=True, num_workers=a.workers, collate_fn=collate)
    vl = DataLoader(val_ds, a.batch, shuffle=False, num_workers=a.workers, collate_fn=collate)

    model = build_detector(a.backbone).to(device)
    params = [p for p in model.parameters() if p.requires_grad]
    opt = torch.optim.SGD(params, lr=a.lr, momentum=0.9, weight_decay=1e-4)
    steps = a.epochs * len(tl)
    sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: 0.5 * (1 + math.cos(math.pi * s / max(1, steps))))

    best = float("inf")
    log: list[dict[str, float]] = []
    for epoch in range(a.epochs):
        model.train()
        running = 0.0
        for images, targets in tqdm(tl, desc=f"epoch {epoch + 1}/{a.epochs}"):
            images = [i.to(device) for i in images]
            targets = [{k: v.to(device) for k, v in t.items()} for t in targets]
            loss = sum(model(images, targets).values())
            opt.zero_grad()
            loss.backward()
            torch.nn.utils.clip_grad_norm_(params, 10.0)
            opt.step()
            sched.step()
            running += float(loss)
        vloss = val_loss(model, vl, device)
        log.append({"epoch": epoch + 1, "train_loss": running / max(1, len(tl)), "val_loss": vloss})
        print(log[-1])
        ckpt = {"model": model.state_dict(), "backbone": a.backbone, "epoch": epoch + 1}
        torch.save(ckpt, out / "last.pt")
        if vloss < best:
            best = vloss
            torch.save(ckpt, out / "best.pt")
        (out / "log.json").write_text(json.dumps(log, indent=2))
    print(f"done; best val loss {best:.4f}. Next: python eval_detector.py, then export_onnx.py")


if __name__ == "__main__":
    main()
