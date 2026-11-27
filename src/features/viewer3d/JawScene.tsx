import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { useTranslation } from 'react-i18next';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { sceneRegistry } from '@/services/sceneRegistry';
import { detectWebGL } from './webgl';
import { SceneContent, type Variant } from './SceneContent';

export interface JawSceneProps {
  /** workspace: full tools; patient: touch-first, simplified; hero: landing, auto-rotate, no wheel capture */
  variant?: 'workspace' | 'patient' | 'hero';
  className?: string;
  /** Show the "synthetic demonstration anatomy" caption over the canvas (default true). */
  showSyntheticLabel?: boolean;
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

export function JawScene({ variant = 'workspace', className = '', showSyntheticLabel = true }: JawSceneProps) {
  const { t } = useTranslation();
  const [webgl] = useState(() => detectWebGL());
  const currentCase = useCaseStore((s) => s.currentCase);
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
      className={`relative overflow-hidden bg-bg-2 ${className}`}
      onPointerDown={(e) => {
        down.current = { x: e.clientX, y: e.clientY };
      }}
    >
      {webgl ? (
        <CanvasBoundary>
          <Canvas
            dpr={[1, 2]}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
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
        <div className="pointer-events-none absolute bottom-2 left-3 select-none text-[11px] text-fg-2">
          {t('viewer.syntheticLabel')}
        </div>
      )}
      {showSyntheticLabel && webgl && currentCase?.sourceType === 'xray-estimate' && (
        <div
          data-testid="estimated-label"
          className="pointer-events-none absolute bottom-2 left-3 select-none text-[11px] text-fg-2"
        >
          {t('viewer.estimatedLabel')}
        </div>
      )}
    </div>
  );
}

export default JawScene;
