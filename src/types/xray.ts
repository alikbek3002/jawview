/**
 * 2D X-ray → estimated 3D ("X-Ray to 3D" module).
 *
 * An ESTIMATED model is a parametric jaw personalised from a 2D radiograph
 * (panoramic / OPG). It is NOT a measured reconstruction: depth, bone thickness,
 * canal positions and millimetre accuracy cannot be recovered from 2D.
 * UI must always say so.
 */

export type ToothStatus = 'present' | 'missing' | 'implant' | 'crown';

export interface ToothEstimate {
  fdi: number;
  status: ToothStatus;
  /** Root length multiplier relative to the population template (0.6..1.4) */
  rootScale: number;
  /** Mesiodistal tilt in degrees, + = crown towards distal (-20..20) */
  tiltDeg: number;
  /** Who set the values: the doctor by hand, or a neural model suggestion */
  origin: 'template' | 'manual' | 'model';
}

export interface JawEstimateParams {
  /** Arch width multiplier (0.85..1.15) */
  archWidth: number;
  /** Arch depth multiplier (0.85..1.15) */
  archDepth: number;
  /** Alveolar bone height multiplier (0.7..1.3) */
  boneHeight: number;
  teeth: Record<number, ToothEstimate>;
}

/** Calibration of the panoramic image: where the dentition lies in image coords (0..1). */
export interface PanoramicCalibration {
  left: number; // patient's right end of the arch (image left)
  right: number;
  occlusalY: number; // occlusal plane line
  upperApexY: number; // approximate level of upper root apices
  lowerApexY: number;
}

export interface XrayImageMeta {
  fileName: string;
  width: number;
  height: number;
  /** true for our generated synthetic sample panoramic */
  isSynthetic: boolean;
  /** when the image was opened in this session (ISO time); names the case */
  loadedAt?: string;
}

/** Pluggable estimator. Manual = doctor annotation; Neural = ONNX model in browser. */
export interface XrayEstimationProvider {
  id: 'manual' | 'neural-onnx';
  /** null if usable, otherwise an i18n key explaining why not (e.g. model file missing) */
  availability(): Promise<string | null>;
  /** Suggest params from the image. Manual provider returns the template. */
  estimate(image: ImageBitmap | HTMLImageElement, calib: PanoramicCalibration, signal?: AbortSignal): Promise<{
    params: JawEstimateParams;
    /** per-tooth detection info if a model ran; never presented as accuracy */
    detections?: Array<{ fdi: number; box: [number, number, number, number]; score: number }>;
    isModelOutput: boolean;
  }>;
}
