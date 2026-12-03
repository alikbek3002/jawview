import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { CanvasTexture } from 'three';
import { useCaseStore } from '@/stores/caseStore';
import { sceneRegistry } from '@/services/sceneRegistry';
import type { QualityTier } from '@/stores/qualityStore';

/**
 * Product-shot lighting, entirely local (no HDR files, nothing from the network):
 * an environment of soft light panels rendered once into a cube map gives enamel and
 * crowns real reflections; a warm key, a cool fill and an ice-blue rim light lift the
 * silhouette off the dark stage.
 */
export function StudioLighting() {
  return (
    <>
      <Environment resolution={128} frames={1} environmentIntensity={0.55}>
        {/* overhead softbox */}
        <Lightformer form="rect" intensity={2.2} color="#fff7ee" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
        {/* side strips: long specular lines along the arch */}
        <Lightformer form="rect" intensity={1.6} color="#e6efff" position={[-6, 1.5, 1]} rotation-y={Math.PI / 2} scale={[6, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#fff1e4" position={[6, 1, 1]} rotation-y={-Math.PI / 2} scale={[6, 1.2, 1]} />
        {/* front fill */}
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[0, 0.5, 6]} scale={[8, 3, 1]} />
        {/* cold rim from behind */}
        <Lightformer form="ring" intensity={2.4} color="#9cc4ff" position={[0, 2, -6]} scale={3} />
        {/* faint warm floor bounce */}
        <Lightformer form="rect" intensity={0.35} color="#ffd9c2" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
      </Environment>
      <ambientLight intensity={0.12} />
      <hemisphereLight args={['#eef3ff', '#2a1f1a', 0.35]} />
      {/* key: warm, above-front-right */}
      <directionalLight position={[70, 120, 110]} intensity={1.6} color="#fff4e8" />
      {/* fill: cool, from the left */}
      <directionalLight position={[-120, 20, 60]} intensity={0.42} color="#d6e4ff" />
      {/* rim: ice blue from behind, separates the jaw from the stage */}
      <directionalLight position={[0, 70, -140]} intensity={1.25} color="#a9c8ff" />
      <directionalLight position={[-90, -20, -90]} intensity={0.45} color="#7fb0ff" />
    </>
  );
}

/** Signature of what is visible: the contact shadow is re-baked only when it changes. */
function useVisibleSignature(): string {
  return useCaseStore((s) => {
    const c = s.currentCase;
    if (!c) return '';
    let sig = c.id;
    for (const o of c.anatomyObjects) if (!o.visibility) sig += `|${o.id}`;
    return sig;
  });
}

/** Static radial-gradient blob — the cheapest believable shadow (low tier). */
function SoftShadow({ y }: { y: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      r.addColorStop(0, 'rgba(0,0,0,0.6)');
      r.addColorStop(0.55, 'rgba(0,0,0,0.24)');
      r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }
    return new CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 4]} renderOrder={-1} raycast={() => null}>
      <planeGeometry args={[150, 120]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Ground shadow under the model. Medium/high: a real contact shadow baked from the model
 * (one depth render, redone only when visibility or the model changes — the camera orbits,
 * the model does not move). Low: the gradient blob.
 */
export function GroundShadow({ y, tier }: { y: number; tier: QualityTier }) {
  const sig = useVisibleSignature();
  const modelVersion = useSyncExternalStore(
    (cb) => sceneRegistry.onModelChange(cb),
    () => sceneRegistry.modelVersion,
  );
  // wait one frame after a change so the new meshes are in the scene before baking
  const [key, setKey] = useState('');
  useEffect(() => {
    const id = requestAnimationFrame(() => setKey(`${sig}#${modelVersion}`));
    return () => cancelAnimationFrame(id);
  }, [sig, modelVersion]);
  if (tier === 'low') return <SoftShadow y={y} />;
  return (
    <ContactShadows
      key={key}
      frames={1}
      position={[0, y, 2]}
      scale={180}
      far={70}
      blur={2.6}
      opacity={0.75}
      resolution={tier === 'high' ? 512 : 256}
      color="#000000"
    />
  );
}
