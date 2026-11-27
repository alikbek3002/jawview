"""Shared constants and preprocessing. MUST match src/engines/xray/neural/{manifest,processing}.ts."""
from __future__ import annotations

from typing import Sequence

from PIL import Image

# Same order as public/models/xray/manifest.json -> labels.fdi
FDI: list[int] = [q * 10 + i for q in (1, 2, 3, 4) for i in range(1, 9)]
# Same order as labels.statuses. 'missing' is only predicted if trained on gap boxes.
STATUSES: list[str] = ["present", "missing", "implant", "crown"]
NUM_CLASSES = len(FDI) * len(STATUSES)  # without background

INPUT_SIZE = 640
PAD_VALUE = 0


def encode_label(fdi: int, status: str) -> int:
    """0-based class id = fdi_index * num_statuses + status_index (manifest 'encoding')."""
    return FDI.index(fdi) * len(STATUSES) + STATUSES.index(status)


def decode_label(label: int) -> tuple[int, str]:
    return FDI[label // len(STATUSES)], STATUSES[label % len(STATUSES)]


def letterbox(img: Image.Image, size: int = INPUT_SIZE) -> tuple[Image.Image, float, int, int]:
    """Grayscale -> RGB, keep aspect, centre on size x size canvas (same rounding as the web)."""
    img = img.convert("L").convert("RGB")
    w, h = img.size
    scale = min(size / w, size / h)
    nw, nh = round(w * scale), round(h * scale)
    pad_x, pad_y = (size - nw) // 2, (size - nh) // 2
    canvas = Image.new("RGB", (size, size), (PAD_VALUE,) * 3)
    canvas.paste(img.resize((nw, nh), Image.BILINEAR), (pad_x, pad_y))
    return canvas, scale, pad_x, pad_y


def map_boxes(boxes: Sequence[Sequence[float]], scale: float, pad_x: int, pad_y: int) -> list[list[float]]:
    """Pixel xyxy in the source image -> pixel xyxy in the letterboxed canvas."""
    return [[b[0] * scale + pad_x, b[1] * scale + pad_y, b[2] * scale + pad_x, b[3] * scale + pad_y] for b in boxes]
