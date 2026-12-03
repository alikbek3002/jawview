import { useEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Object3D } from 'three';
import { sceneRegistry } from '@/services/sceneRegistry';
import { prefersReducedMotion } from '@/components/motion';

/**
 * The jaw assembles itself the first time a scene shows a generated model: the two jaws
 * close in like a bite and the teeth erupt from the gums, front teeth first, outwards
 * along the arch. Only position and scale are touched (anatomySync owns materials and
 * visibility); every mesh returns exactly to its base transform. Skipped for imported
 * models, on estimate rebuilds (sliders) and with reduced motion.
 */

interface Item {
  obj: Object3D;
  pos: Vector3;
  scale: Vector3;
  /** offset along Y at t = 0 */
  dy: number;
  /** scale factor at t = 0 */
  s0: number;
  delay: number;
  dur: number;
  kind: 'bone' | 'tooth';
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function collect(root: Object3D, slow: number): Item[] {
  const items: Item[] = [];
  for (const obj of root.children) {
    const id = String(obj.userData.anatomyId ?? obj.name ?? '');
    const gap = obj.userData.gapFdi as number | undefined;
    const tooth = id.match(/^tooth-(\d)(\d)$/);
    const fdi = tooth ? Number(tooth[1] + tooth[2]) : gap;
    const base = { obj, pos: obj.position.clone(), scale: obj.scale.clone() };
    if (id === 'upper-jaw' || id === 'lower-jaw') {
      const up = id === 'upper-jaw';
      items.push({ ...base, dy: up ? 14 : -14, s0: 0.95, delay: 0, dur: 900 * slow, kind: 'bone' });
    } else if (fdi) {
      const quadrant = Math.floor(fdi / 10);
      const pos = fdi % 10; // 1 = central incisor … 8 = third molar
      const upper = quadrant === 1 || quadrant === 2;
      items.push({
        ...base,
        dy: upper ? 9 : -9,
        s0: 0.55,
        delay: (260 + (pos - 1) * 55 + (upper ? 0 : 30)) * slow,
        dur: 620 * slow,
        kind: 'tooth',
      });
    }
  }
  return items;
}

export function IntroAssembly({ slow = 1 }: { slow?: number }) {
  const run = useRef<{ t0: number; items: Item[] } | null>(null);
  const played = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    return sceneRegistry.onModelChange(() => {
      if (played.current) return;
      played.current = true;
      const root = sceneRegistry.modelRoot;
      if (!root || !/synthetic-demo-jaw|xray-estimated-jaw/.test(root.name)) return;
      const items = collect(root, slow);
      // start pose right away, so the first rendered frame is already "before"
      for (const it of items) {
        it.obj.position.set(it.pos.x, it.pos.y + it.dy, it.pos.z);
        it.obj.scale.copy(it.scale).multiplyScalar(it.s0);
      }
      run.current = { t0: -1, items };
    });
  }, [slow]);

  // a replaced model (estimate rebuild, case switch) must never keep a half-animated pose
  useEffect(
    () =>
      sceneRegistry.onModelChange(() => {
        const r = run.current;
        if (r && sceneRegistry.modelRoot && r.items[0] && r.items[0].obj.parent !== sceneRegistry.modelRoot) run.current = null;
      }),
    [],
  );

  useFrame((state) => {
    const r = run.current;
    if (!r) return;
    const now = state.clock.elapsedTime * 1000;
    if (r.t0 < 0) r.t0 = now;
    const el = now - r.t0;
    let done = true;
    for (const it of r.items) {
      const t = Math.min(1, Math.max(0, (el - it.delay) / it.dur));
      if (t < 1) done = false;
      const k = it.kind === 'tooth' ? easeOutBack(t) : easeOutCubic(t);
      const kPos = easeOutCubic(t);
      it.obj.position.set(it.pos.x, it.pos.y + it.dy * (1 - kPos), it.pos.z);
      const s = it.s0 + (1 - it.s0) * k;
      it.obj.scale.set(it.scale.x * s, it.scale.y * s, it.scale.z * s);
    }
    if (done) {
      for (const it of r.items) {
        it.obj.position.copy(it.pos);
        it.obj.scale.copy(it.scale);
      }
      run.current = null;
    }
  });
  return null;
}

/**
 * Landing only: the model leans towards the pointer, on a soft spring — decorative, so it
 * may lag a little behind the hand. Disabled with reduced motion and on touch.
 */
export function PointerTilt({ target, strength = 0.14 }: { target: RefObject<Object3D | null>; strength?: number }) {
  const goal = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia?.('(pointer: fine)').matches) return;
    const on = (e: PointerEvent) => {
      goal.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      goal.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, []);
  useFrame((_, dt) => {
    const o = target.current;
    if (!o) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 3.2);
    o.rotation.y += (goal.current.x * strength - o.rotation.y) * k;
    o.rotation.x += (goal.current.y * strength * 0.55 - o.rotation.x) * k;
  });
  return null;
}
