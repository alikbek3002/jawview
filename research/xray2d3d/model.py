"""Detector factory shared by training, evaluation and export."""
from __future__ import annotations

import torchvision
from torchvision.models.detection import FasterRCNN
from torchvision.models.detection.faster_rcnn import FastRCNNPredictor

from common import INPUT_SIZE, NUM_CLASSES


def build_detector(backbone: str = "mobilenet", pretrained: bool = True, size: int = INPUT_SIZE) -> FasterRCNN:
    """Faster R-CNN; num_classes includes background (+1).

    min_size = max_size = size makes the internal resize a no-op on our letterboxed
    S x S inputs, so the browser sees exactly what training saw. The model normalises
    with ImageNet mean/std internally -> manifest mean=[0,0,0], std=[1,1,1].
    """
    weights = "DEFAULT" if pretrained else None
    if backbone == "mobilenet":
        model = torchvision.models.detection.fasterrcnn_mobilenet_v3_large_fpn(weights=weights)
    elif backbone == "resnet50":
        model = torchvision.models.detection.fasterrcnn_resnet50_fpn_v2(weights=weights)
    else:
        raise ValueError(backbone)
    in_features = model.roi_heads.box_predictor.cls_score.in_features
    model.roi_heads.box_predictor = FastRCNNPredictor(in_features, NUM_CLASSES + 1)
    model.transform.min_size = (size,)
    model.transform.max_size = size
    model.roi_heads.detections_per_img = 64
    return model
