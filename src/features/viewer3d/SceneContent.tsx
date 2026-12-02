import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { GizmoHelper, GizmoViewport, OrbitControls } from '@react-three/drei';
import { CanvasTexture, MOUSE, PMREMGenerator, TOUCH, type Group } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { sceneRegistry } from '@/services/sceneRegistry';
import { CameraRig } from './CameraRig';
import { DemoModel, EstimatedModel, ImportedModel, syncNow } from './models';

export type Variant = 'workspace' | 'preview' | 'patient' | 'hero';

/** Local, offline studio lighting for physically based materials (no network HDRs). */
function StudioEnvironment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    room.traverse((o) => {
      const m = o as unknown as { geometry?: { dispose: () => void }; material?: { dispose: () => void } };
      m.geometry?.dispose();
      m.material?.dispose();
    });
    pmrem.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);
  return null;
}

function RenderContext() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    sceneRegistry.setRenderContext(gl, scene, camera);
    return () => {
      if (sceneRegistry.gl === gl) sceneRegistry.setRenderContext(null, null, null);
    };
  }, [gl, scene, camera]);
  return null;
}

/** Soft contact shadow under the jaw: a static radial-gradient texture (no extra render pass). */
function SoftShadow({ y }: { y: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      r.addColorStop(0, 'rgba(0,0,0,0.55)');
      r.addColorStop(0.55, 'rgba(0,0,0,0.22)');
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

/** Real frame-rate measurement; writes to the store ~2x/s (no React re-render per frame). */
function FpsMeter() {
  const acc = useRef({ frames: 0, time: 0, samples: [] as number[] });
  useFrame((_, dt) => {
    const a = acc.current;
    a.frames++;
    a.time += dt;
    if (a.time >= 0.5) {
      a.samples.push(a.frames / a.time);
      if (a.samples.length > 4) a.samples.shift();
      a.frames = 0;
      a.time = 0;
      const avg = a.samples.reduce((s, v) => s + v, 0) / a.samples.length;
      const rounded = Math.round(avg);
      if (useViewerStore.getState().fps !== rounded) useViewerStore.getState().setFps(rounded);
    }
  });
  useEffect(
    () => () => {
      useViewerStore.getState().setFps(null);
    },
    [],
  );
  return null;
}

/** Store -> materials, outside React render. */
function AnatomySync() {
  useEffect(() => {
    syncNow();
    const unCase = useCaseStore.subscribe((s, prev) => {
      if (
        s.currentCase !== prev.currentCase ||
        s.selectedObjectId !== prev.selectedObjectId ||
        s.hoveredObjectId !== prev.hoveredObjectId
      )
        syncNow();
    });
    const unView = useViewerStore.subscribe((s, prev) => {
      if (s.showRoots !== prev.showRoots || s.highlightChanges !== prev.highlightChanges) syncNow();
    });
    return () => {
      unCase();
      unView();
    };
  }, []);
  return null;
}

/** Maps the active tool to the left mouse button. */
function ToolBinding({ variant }: { variant: Variant }) {
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  useEffect(() => {
    if (!controls) return;
    const apply = (tool: string) => {
      const left =
        variant !== 'workspace' && variant !== 'preview' ? MOUSE.ROTATE : tool === 'pan' ? MOUSE.PAN : tool === 'zoom' ? MOUSE.DOLLY : MOUSE.ROTATE;
      controls.mouseButtons = { LEFT: left, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
    };
    apply(useViewerStore.getState().activeTool);
    controls.touches = { ONE: TOUCH.ROTATE, TWO: variant === 'hero' ? TOUCH.ROTATE : TOUCH.DOLLY_PAN };
    if (variant === 'hero' && controls.domElement) {
      // let the page keep scrolling vertically on touch devices
      (controls.domElement as HTMLElement).style.touchAction = 'pan-y';
    }
    return useViewerStore.subscribe((s, p) => {
      if (s.activeTool !== p.activeTool) apply(s.activeTool);
    });
  }, [controls, variant]);
  return null;
}

function Model() {
  const sourceType = useCaseStore((s) => s.currentCase?.sourceType ?? 'synthetic-demo');
  const caseId = useCaseStore((s) => s.currentCase?.id);
  if (sourceType === 'imported-3d-model') {
    const root = sceneRegistry.importedRoot;
    return root ? <ImportedModel key={caseId} root={root} /> : null;
  }
  if (sourceType === 'xray-estimate') return <EstimatedModel key={caseId} />;
  return <DemoModel />;
}

export function SceneContent({ variant }: { variant: Variant }) {
  const modelRef = useRef<Group>(null);
  const showGrid = useViewerStore((s) => s.showGrid);
  const showAxes = useViewerStore((s) => s.showAxes);
  const presenting = useViewerStore((s) => s.presenting);
  const interactive = variant !== 'hero';
  const autoRotate = variant === 'hero' || (variant === 'workspace' && presenting);

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!e.object.visible) return;
    e.stopPropagation();
    const id = e.object.userData.anatomyId as string | undefined;
    if (id) useCaseStore.getState().hover(id);
    document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    useCaseStore.getState().hover(null);
    document.body.style.cursor = '';
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!e.object.visible) return;
    e.stopPropagation();
    if (e.delta > 5) return; // it was a drag
    const id = e.object.userData.anatomyId as string | undefined;
    if (id) useCaseStore.getState().select(id);
  };
  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    [],
  );

  return (
    <>
      <color attach="background" args={['#1b1c20']} />
      <StudioEnvironment />
      <RenderContext />
      <FpsMeter />
      <AnatomySync />
      <ambientLight intensity={0.28} />
      <hemisphereLight args={['#f6f4ff', '#3a2a22', 0.45]} />
      {/* soft key from above-front, cool fill from the side, warm rim from behind */}
      <directionalLight position={[60, 110, 120]} intensity={1.45} color="#fff6ec" />
      <directionalLight position={[-110, 30, 70]} intensity={0.5} color="#dce8ff" />
      <directionalLight position={[20, 60, -130]} intensity={0.65} color="#ffe6d6" />

      <group
        ref={modelRef}
        onPointerMove={interactive ? onMove : undefined}
        onPointerOut={interactive ? onOut : undefined}
        onClick={interactive ? onClick : undefined}
      >
        <Model />
      </group>

      <SoftShadow y={-49} />
      {variant === 'workspace' && showGrid && <gridHelper args={[260, 26, '#3a3c42', '#26282d']} position={[0, -52, 0]} />}

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.09}
        rotateSpeed={variant === 'patient' ? 0.7 : 0.85}
        enableZoom={variant !== 'hero'}
        enablePan={variant === 'workspace' || variant === 'preview'}
        autoRotate={autoRotate}
        autoRotateSpeed={variant === 'hero' ? 0.6 : 0.8}
        screenSpacePanning
      />
      <ToolBinding variant={variant} />
      <CameraRig modelRef={modelRef} margin={variant === 'hero' ? 0.95 : variant === 'patient' ? 0.9 : 1.08} />

      {variant === 'workspace' && showAxes && !presenting && (
        <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
          <GizmoViewport axisColors={['#c46a64', '#6fae7f', '#6f93cf']} labelColor="#151619" />
        </GizmoHelper>
      )}
    </>
  );
}
