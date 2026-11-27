"""Synthesise a panoramic-like DRR (digitally reconstructed radiograph) from a CBCT volume.

Produces Stage-3 training pairs: (2D panoramic-like image, 2D tooth label projection,
per-tooth 3D targets measured in the CBCT). The 3D targets are what a 2D->3D model should
learn to predict from the 2D image.

    python drr/generate_drr.py --ct case.nii.gz --labels case_teeth.nii.gz --out out/case

Method (simplified orthopantomography geometry, NOT a physical simulation of a real OPG device):
 1. Panoramic focal curve: a parabola y = a*x^2 + b*x + c in the axial plane, fitted to tooth
    centroids from the label volume (or given via --curve a b c in mm).
 2. For every arc-length position u on the curve and every height z, cast a ray along the
    curve normal through a slab of +/- --thickness mm (the "focal trough").
 3. Beer-Lambert: I = exp(-sum(mu * ds)); we output 1 - I so bone/teeth are bright like an OPG.
    mu is a linear map of HU (water = 0.02 /mm), clipped at 0 for air.
 4. Labels are projected by the longest path length per tooth along each ray.

Assumptions: NIfTI voxel axes (i, j, k) ~ (left-right, anterior-posterior, inferior-superior),
which holds for most CBCT exports after `nibabel.as_closest_canonical`. Check visually.
Real OPG devices have a rotating centre and horizontal/vertical magnification that differ;
domain gap between DRR and real OPG must be measured (Stage 3 README).

Data: only de-identified volumes with a licence permitting this use. Never commit volumes.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import nibabel as nib
import numpy as np
from PIL import Image
from scipy import ndimage

MU_WATER_PER_MM = 0.02


def hu_to_mu(hu: np.ndarray) -> np.ndarray:
    """Linear attenuation per mm from Hounsfield units (air -> 0)."""
    return np.clip(MU_WATER_PER_MM * (1.0 + hu / 1000.0), 0.0, None)


def fit_arch(labels: np.ndarray, spacing: np.ndarray) -> tuple[float, float, float]:
    """Fit y = a x^2 + b x + c (mm) to tooth centroids in the axial plane."""
    ids = [int(i) for i in np.unique(labels) if i > 0]
    if len(ids) < 3:
        raise ValueError("need >= 3 labelled teeth to fit the arch; pass --curve")
    cents = ndimage.center_of_mass(labels > 0, labels, ids)
    pts = np.asarray(cents)[:, :2] * spacing[:2]
    a, b, c = np.polyfit(pts[:, 0], pts[:, 1], 2)
    return float(a), float(b), float(c)


def sample_curve(abc: tuple[float, float, float], x_range: tuple[float, float], n: int):
    """Equally spaced (by arc length) points and unit normals on the parabola, in mm."""
    a, b, c = abc
    xs = np.linspace(*x_range, 4000)
    ys = a * xs**2 + b * xs + c
    seg = np.hypot(np.diff(xs), np.diff(ys))
    s = np.concatenate([[0.0], np.cumsum(seg)])
    su = np.linspace(0.0, s[-1], n)
    x = np.interp(su, s, xs)
    y = a * x**2 + b * x + c
    tx, ty = np.ones_like(x), 2 * a * x + b
    norm = np.hypot(tx, ty)
    nx, ny = -ty / norm, tx / norm  # normal (rotate tangent by 90 degrees)
    return x, y, nx, ny, float(s[-1])


def generate(
    ct: np.ndarray,
    spacing: np.ndarray,
    labels: np.ndarray | None,
    abc: tuple[float, float, float],
    width_px: int,
    thickness_mm: float,
    step_mm: float,
) -> tuple[np.ndarray, np.ndarray | None, float]:
    mu = hu_to_mu(ct.astype(np.float32))
    size_mm = np.asarray(ct.shape) * spacing
    # sample the curve inside the volume's x extent (5 % inset)
    x, y, nx, ny, arc_len = sample_curve(abc, (0.05 * size_mm[0], 0.95 * size_mm[0]), width_px)
    nz = ct.shape[2]
    t = np.arange(-thickness_mm, thickness_mm + 1e-6, step_mm)  # along the normal
    # world mm coordinates for every (u, t) pair, then broadcast over z
    px = (x[:, None] + nx[:, None] * t[None, :]) / spacing[0]
    py = (y[:, None] + ny[:, None] * t[None, :]) / spacing[1]
    drr = np.zeros((nz, width_px), dtype=np.float32)
    lab2d = np.zeros((nz, width_px), dtype=np.int32) if labels is not None else None
    for k in range(nz):
        coords = np.stack([px.ravel(), py.ravel(), np.full(px.size, k, dtype=np.float64)])
        line = ndimage.map_coordinates(mu, coords, order=1, mode="constant", cval=0.0).reshape(px.shape)
        drr[nz - 1 - k] = 1.0 - np.exp(-line.sum(axis=1) * step_mm)  # superior at the top
        if labels is not None and lab2d is not None:
            lv = ndimage.map_coordinates(labels, coords, order=0, mode="constant", cval=0).reshape(px.shape)
            for u in range(width_px):
                vals, counts = np.unique(lv[u][lv[u] > 0], return_counts=True)
                if len(vals):
                    lab2d[nz - 1 - k, u] = int(vals[np.argmax(counts)])
    return drr, lab2d, arc_len


def tooth_targets(labels: np.ndarray, spacing: np.ndarray) -> dict[str, dict[str, object]]:
    """Per-tooth 3D targets in mm: centroid, principal axis, length along it, volume."""
    out: dict[str, dict[str, object]] = {}
    for lid in (int(i) for i in np.unique(labels) if i > 0):
        pts = np.argwhere(labels == lid) * spacing
        if len(pts) < 10:
            continue
        c = pts.mean(axis=0)
        _, _, vt = np.linalg.svd(pts - c, full_matrices=False)
        axis = vt[0]
        proj = (pts - c) @ axis
        out[str(lid)] = {
            "centroid_mm": c.round(3).tolist(),
            "axis": axis.round(4).tolist(),
            "length_mm": float(proj.max() - proj.min()),
            "volume_mm3": float(len(pts) * np.prod(spacing)),
        }
    return out


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--ct", required=True, help="CBCT NIfTI in HU")
    p.add_argument("--labels", default=None, help="tooth instance label NIfTI (label id = FDI if available)")
    p.add_argument("--curve", nargs=3, type=float, default=None, metavar=("A", "B", "C"))
    p.add_argument("--width", type=int, default=1024, help="output width in pixels")
    p.add_argument("--thickness", type=float, default=10.0, help="half thickness of focal trough, mm")
    p.add_argument("--step", type=float, default=0.5, help="ray sampling step, mm")
    p.add_argument("--out", required=True, help="output prefix")
    a = p.parse_args()

    ct_img = nib.as_closest_canonical(nib.load(a.ct))
    ct = np.asanyarray(ct_img.dataobj)
    spacing = np.asarray(ct_img.header.get_zooms()[:3], dtype=np.float64)
    labels = None
    if a.labels:
        labels = np.asanyarray(nib.as_closest_canonical(nib.load(a.labels)).dataobj).astype(np.int32)
        if labels.shape != ct.shape:
            raise ValueError("label volume shape differs from CT")
    if a.curve is not None:
        abc = (a.curve[0], a.curve[1], a.curve[2])
    elif labels is not None:
        abc = fit_arch(labels, spacing)
    else:
        raise SystemExit("provide --labels (to fit the arch) or --curve A B C")

    drr, lab2d, arc_len = generate(ct, spacing, labels, abc, a.width, a.thickness, a.step)
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    lo, hi = np.percentile(drr, [1, 99.5])
    img = np.clip((drr - lo) / max(hi - lo, 1e-6), 0, 1)
    Image.fromarray((img * 255).astype(np.uint8)).save(out.with_suffix(".drr.png"))
    np.save(out.with_suffix(".drr.npy"), drr)
    meta: dict[str, object] = {
        "source": Path(a.ct).name,
        "spacing_mm": spacing.tolist(),
        "curve_abc_mm": list(abc),
        "arc_length_mm": arc_len,
        "pixel_width_mm": arc_len / a.width,
        "pixel_height_mm": float(spacing[2]),
        "thickness_mm": a.thickness,
        "synthetic": True,
    }
    if labels is not None and lab2d is not None:
        np.save(out.with_suffix(".labels2d.npy"), lab2d)
        meta["teeth3d"] = tooth_targets(labels, spacing)
    out.with_suffix(".json").write_text(json.dumps(meta, indent=2))
    print("wrote", out.with_suffix(".drr.png"))


if __name__ == "__main__":
    main()
