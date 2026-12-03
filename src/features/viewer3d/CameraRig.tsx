import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Box3, MathUtils, PerspectiveCamera, Sphere, Vector3, type Mesh, type Object3D } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraPreset } from '@/types/anatomy';
import { useViewerStore } from '@/stores/viewerStore';
import { sceneRegistry } from '@/services/sceneRegistry';

const DIRS: Record<CameraPreset, [number, number, number]> = {
  iso: [0.62, 0.42, 1],
  front: [0, 0.02, 1],
  back: [0, 0.02, -1],
  // left = patient's left side (+X), right = patient's right side (-X)
  left: [1, 0.02, 0],
  right: [-1, 0.02, 0],
  top: [0, 1, 0.02],
  bottom: [0, -1, 0.02],
};

const DURATION = 0.75;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Bounding sphere of visible meshes (falls back to everything). */
export function fitSphere(root: Object3D | null): Sphere {
  const box = new Box3();
  const all = new Box3();
  if (root) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
      all.union(bb);
      let v = true;
      let cur: Object3D | null = m;
      while (cur) {
        if (!cur.visible) v = false;
        cur = cur.parent;
      }
      if (v) box.union(bb);
    });
  }
  const use = box.isEmpty() ? all : box;
  if (use.isEmpty()) return new Sphere(new Vector3(), 50);
  return use.getBoundingSphere(new Sphere());
}

/** World-space centre of a registered object's mesh (null if it is not in the scene). */
function focusPoint(id: string): Vector3 | null {
  const o = sceneRegistry.meshes.get(id);
  if (!o || !o.visible) return null;
  const box = new Box3().setFromObject(o);
  return box.isEmpty() ? null : box.getCenter(new Vector3());
}

/**
 * Smoothly animates the camera to `viewerStore.cameraRequest` presets and fits
 * the distance to the model. The request is consumed inside useFrame so the
 * model is guaranteed to be mounted when the fit is computed.
 */
export function CameraRig({ modelRef, margin = 1.08 }: { modelRef: RefObject<Object3D | null>; margin?: number }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const size = useThree((s) => s.size);
  const pending = useRef<CameraPreset | 'reset' | null>(useViewerStore.getState().cameraRequest.preset);
  const pendingFocus = useRef<string | null>(null);
  const first = useRef(true);
  const anim = useRef<{
    t: number;
    fromPos: Vector3;
    toPos: Vector3;
    fromTarget: Vector3;
    toTarget: Vector3;
  } | null>(null);

  useEffect(
    () =>
      useViewerStore.subscribe((s, prev) => {
        if (s.cameraRequest.nonce !== prev.cameraRequest.nonce) {
          pending.current = s.cameraRequest.preset;
          pendingFocus.current = s.cameraRequest.focusId ?? null;
        }
      }),
    [],
  );

  useFrame((_, dt) => {
    if (pending.current && controls && modelRef.current) {
      const preset = pending.current === 'reset' ? 'iso' : pending.current;
      pending.current = null;
      const sphere = fitSphere(modelRef.current);
      const fov = MathUtils.degToRad(camera.fov);
      const aspect = size.width / Math.max(1, size.height);
      const hfov = 2 * Math.atan(Math.tan(fov / 2) * aspect);
      const dist = (sphere.radius / Math.sin(Math.min(fov, hfov) / 2)) * margin;
      const dir = new Vector3(...DIRS[preset]).normalize();
      let target = sphere.center.clone();
      let fitDist = dist;
      const focus = pendingFocus.current ? focusPoint(pendingFocus.current) : null;
      pendingFocus.current = null;
      if (focus) {
        // look at the object from outside the arch, slightly from above/below its jaw
        const out = focus.clone().sub(sphere.center);
        const vertical = Math.sign(out.y || 1) * 0.35;
        out.y = 0;
        if (out.lengthSq() < 1e-6) out.set(0, 0, 1);
        out.normalize();
        dir.set(out.x, vertical, out.z + 0.25).normalize();
        target = sphere.center.clone().lerp(focus, 0.45);
        fitDist = dist * 0.78;
      }
      const toPos = target.clone().add(dir.multiplyScalar(fitDist));
      camera.near = Math.max(0.1, dist / 100);
      camera.far = dist * 20;
      camera.updateProjectionMatrix();
      controls.minDistance = sphere.radius * 0.4;
      controls.maxDistance = dist * 4;
      if (first.current) {
        first.current = false;
        camera.position.copy(toPos);
        controls.target.copy(target);
        controls.update();
      } else {
        anim.current = {
          t: 0,
          fromPos: camera.position.clone(),
          toPos,
          fromTarget: controls.target.clone(),
          toTarget: target,
        };
      }
    }
    const a = anim.current;
    if (a && controls) {
      a.t = Math.min(1, a.t + dt / DURATION);
      const k = ease(a.t);
      // interpolate on a sphere around the target for an orbit-like move
      const fromOff = a.fromPos.clone().sub(a.fromTarget);
      const toOff = a.toPos.clone().sub(a.toTarget);
      const r = MathUtils.lerp(fromOff.length(), toOff.length(), k);
      const dir = fromOff.normalize().lerp(toOff.normalize(), k);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0.02, 1);
      const target = a.fromTarget.clone().lerp(a.toTarget, k);
      camera.position.copy(target).add(dir.normalize().multiplyScalar(r));
      controls.target.copy(target);
      controls.update();
      if (a.t >= 1) anim.current = null;
    }
  });
  return null;
}
