"""DENTEX (MICCAI 2023) COCO-style loader -> FDI-labelled detection targets.

DENTEX annotations (quadrant-enumeration subset) use three category lists per box:
`category_id_1` = quadrant (0..3 -> Q1..Q4), `category_id_2` = enumeration (0..7 -> tooth 1..8),
and for the diagnosis subset `category_id_3` = diagnosis. We map quadrant+enumeration to FDI.
Status: DENTEX has no implant/crown labels -> everything is 'present' unless an extra
annotation file (``status_overrides``: {image_file: {fdi: status}}) is provided by our clinicians.

Verify the DENTEX licence (CC BY-NC-SA 4.0 at time of writing — non-commercial!) before use.
Field names differ between releases; check against the JSON you downloaded.
"""
from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Any

import torch
from PIL import Image
from torch.utils.data import Dataset
from torchvision.transforms.functional import to_tensor

from common import INPUT_SIZE, encode_label, letterbox, map_boxes


def fdi_from_dentex(quadrant_idx: int, enum_idx: int) -> int:
    """Quadrant 0..3 and enumeration 0..7 -> FDI (11..48)."""
    if not (0 <= quadrant_idx <= 3 and 0 <= enum_idx <= 7):
        raise ValueError(f"bad DENTEX ids q={quadrant_idx} e={enum_idx}")
    return (quadrant_idx + 1) * 10 + (enum_idx + 1)


class DentexDetection(Dataset):
    """Returns (image_tensor[3,S,S] in 0..1, target) for torchvision detectors.

    ``crop_jitter``: mimic the web provider, which crops to the doctor's calibration lines
    plus a margin. We crop to the union of GT boxes plus a random 2-15 % margin.
    """

    def __init__(
        self,
        images_dir: str | Path,
        annotations_json: str | Path,
        size: int = INPUT_SIZE,
        train: bool = True,
        status_overrides: str | Path | None = None,
        crop_jitter: bool = True,
    ) -> None:
        self.images_dir = Path(images_dir)
        self.size = size
        self.train = train
        self.crop_jitter = crop_jitter
        coco: dict[str, Any] = json.loads(Path(annotations_json).read_text(encoding="utf8"))
        self.images: list[dict[str, Any]] = coco["images"]
        self.anns: dict[int, list[dict[str, Any]]] = {}
        for a in coco["annotations"]:
            self.anns.setdefault(a["image_id"], []).append(a)
        self.overrides: dict[str, dict[str, str]] = (
            json.loads(Path(status_overrides).read_text(encoding="utf8")) if status_overrides else {}
        )

    def __len__(self) -> int:
        return len(self.images)

    def __getitem__(self, idx: int) -> tuple[torch.Tensor, dict[str, torch.Tensor]]:
        info = self.images[idx]
        img = Image.open(self.images_dir / info["file_name"])
        boxes: list[list[float]] = []
        labels: list[int] = []
        ov = self.overrides.get(info["file_name"], {})
        for a in self.anns.get(info["id"], []):
            fdi = fdi_from_dentex(int(a["category_id_1"]), int(a["category_id_2"]))
            x, y, w, h = a["bbox"]  # COCO xywh, pixels
            if w <= 1 or h <= 1:
                continue
            boxes.append([x, y, x + w, y + h])
            labels.append(encode_label(fdi, ov.get(str(fdi), "present")))

        if self.crop_jitter and boxes:
            m = random.uniform(0.02, 0.15) if self.train else 0.08
            x1 = min(b[0] for b in boxes); y1 = min(b[1] for b in boxes)
            x2 = max(b[2] for b in boxes); y2 = max(b[3] for b in boxes)
            mx, my = (x2 - x1) * m, (y2 - y1) * m
            cx1, cy1 = max(0, int(x1 - mx)), max(0, int(y1 - my))
            cx2, cy2 = min(img.width, int(x2 + mx)), min(img.height, int(y2 + my))
            img = img.crop((cx1, cy1, cx2, cy2))
            boxes = [[b[0] - cx1, b[1] - cy1, b[2] - cx1, b[3] - cy1] for b in boxes]

        canvas, scale, px, py = letterbox(img, self.size)
        boxes = map_boxes(boxes, scale, px, py)
        # NOTE: no horizontal flip — it would swap left/right FDI quadrants.
        target = {
            "boxes": torch.tensor(boxes, dtype=torch.float32).reshape(-1, 4),
            # torchvision reserves 0 for background -> shift by +1; export removes the shift.
            "labels": torch.tensor([l + 1 for l in labels], dtype=torch.int64),
            "image_id": torch.tensor(idx),
        }
        return to_tensor(canvas), target


def collate(batch: list[tuple[torch.Tensor, dict[str, torch.Tensor]]]):
    return tuple(zip(*batch))
