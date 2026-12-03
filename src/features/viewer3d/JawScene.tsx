import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { sceneRegistry } from '@/services/sceneRegistry';
import { detectWebGL } from './webgl';
import { SceneContent, type Variant } from './SceneContent';
import { dprFor, useQuality } from '@/stores/qualityStore';

export interface JawSceneProps {
  /** workspace: full tools; preview: like workspace without grid/axes; patient: touch-first; hero: landing, auto-rotate */
  variant?: 'workspace' | 'preview' | 'patient' | 'hero';
  className?: string;
  /** Show the "synthetic demonstration anatomy" caption over the canvas (default true). */
  showSyntheticLabel?: boolean;
  /** Where the (always shown) "estimated 3D" chip sits for X-ray estimate cases. */
  estimateLabel?: 'top' | 'bottom';
  /** Stop rendering (e.g. scrolled off-screen on the landing) without tearing down the scene. */
  paused?: boolean;
}

function Message({ k }: { k: string }) {
  const { t } = useTranslation();
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-fg-2" role="alert">
      {t(k)}
    </div>
  );
}

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.error('[JawScene]', err);
  }
  render() {
    return this.state.failed ? <Message k="viewer.error" /> : this.props.children;
  }
}

export function JawScene({ variant = 'workspace', className = '', showSyntheticLabel = true, estimateLabel = 'top', paused = false }: JawSceneProps) {
  const tier = useQuality((s) => s.tier);
  const { t } = useTranslation();
  const [webgl] = useState(() => detectWebGL());
  const currentCase = useCaseStore((s) => s.currentCase);
  const presenting = useViewerStore((s) => s.presenting) && variant === 'workspace';
  const down = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    useViewerStore.getState().setWebglAvailable(webgl);
  }, [webgl]);

  // the scene always needs a case; open the default demo when nothing is loaded
  useEffect(() => {
    if (!useCaseStore.getState().currentCase) useCaseStore.getState().loadDemoCase();
  }, []);

  const isImported = currentCase?.sourceType === 'imported-3d-model';
  const importedMissing = isImported && !sceneRegistry.importedRoot;
  const v: Variant = variant;

  return (
    <div
      data-testid="jaw-canvas"
      data-variant={variant}
      data-quality={tier}
      className={`jv-stage relative overflow-hidden ${className}`}
      onPointerDown={(e) => {
        down.current = { x: e.clientX, y: e.clientY };
      }}
    >
      {webgl ? (
        <CanvasBoundary>
          <Canvas
            dpr={dprFor(tier)}
            frameloop={paused ? 'never' : 'always'}
            gl={{ antialias: tier !== 'low', alpha: tier !== 'low' || variant === 'hero', powerPreference: 'high-performance' }}
            camera={{ fov: 32, near: 1, far: 4000, position: [70, 45, 150] }}
            onPointerMissed={(e) => {
              if (variant === 'hero') return;
              const d = down.current;
              if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
              useCaseStore.getState().select(null);
            }}
            style={{ touchAction: variant === 'hero' ? 'pan-y' : 'none' }}
          >
            <SceneContent variant={v} />
          </Canvas>
        </CanvasBoundary>
      ) : (
        <Message k="viewer.webgl" />
      )}
      {importedMissing && <Message k="viewer.importedMissing" />}
      {showSyntheticLabel && webgl && currentCase?.isDemo && (
        <div className="pointer-events-none absolute bottom-2.5 left-3 z-10 text-[12px] text-fg-3 select-none">
          {t('viewer.syntheticLabel')}
        </div>
      )}
      {/* Honesty rule: every view of an estimate says so — not optional, not hideable. */}
      {currentCase?.sourceType === 'xray-estimate' && (
        <div
          data-testid="estimated-label"
          className={`pointer-events-none absolute inset-x-2 z-10 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-2 glass jv-pop rounded-[12px] text-center leading-tight text-fg select-none ${
            presenting ? 'px-4 py-2.5 text-[17px]' : 'px-3 py-1.5 text-[12.5px]'
          } ${estimateLabel === 'top' ? 'top-3' : 'bottom-3'}`}
        >
          <Info size={presenting ? 18 : 14} className="shrink-0 text-fg-3" aria-hidden />
          {t('viewer.estimatedLabel')}
        </div>
      )}
    </div>
  );
}

export default JawScene;
