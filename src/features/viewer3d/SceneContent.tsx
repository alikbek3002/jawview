import { useEffect, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { GizmoHelper, GizmoViewport, OrbitControls } from '@react-three/drei';
import { MOUSE, PMREMGenerator, TOUCH, type Group } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { sceneRegistry } from '@/services/sceneRegistry';
import { CameraRig } from './CameraRig';
import { DemoModel, EstimatedModel, ImportedModel, syncNow } from './models';

export type Variant = 'workspace' | 'patient' | 'hero';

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
    return useCaseStore.subscribe((s, prev) => {
      if (
        s.currentCase !== prev.currentCase ||
        s.selectedObjectId !== prev.selectedObjectId ||
        s.hoveredObjectId !== prev.hoveredObjectId
      )
        syncNow();
    });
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
        variant !== 'workspace' ? MOUSE.ROTATE : tool === 'pan' ? MOUSE.PAN : tool === 'zoom' ? MOUSE.DOLLY : MOUSE.ROTATE;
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
  const interactive = variant !== 'hero';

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
      <color attach="background" args={[variant === 'hero' ? '#0B1118' : '#101923']} />
      <StudioEnvironment />
      <RenderContext />
      <FpsMeter />
      <AnatomySync />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#f4f7ff', '#2a2218', 0.35]} />
      <directionalLight position={[70, 90, 120]} intensity={1.6} />
      <directionalLight position={[-90, 20, 60]} intensity={0.55} color="#dfe9ff" />
      <directionalLight position={[0, 50, -120]} intensity={0.45} />

      <group
        ref={modelRef}
        onPointerMove={interactive ? onMove : undefined}
        onPointerOut={interactive ? onOut : undefined}
        onClick={interactive ? onClick : undefined}
      >
        <Model />
      </group>

      {variant === 'workspace' && showGrid && <gridHelper args={[260, 26, '#2c3d4e', '#1b2834']} position={[0, -52, 0]} />}

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.09}
        rotateSpeed={variant === 'patient' ? 0.7 : 0.85}
        enableZoom={variant !== 'hero'}
        enablePan={variant === 'workspace'}
        autoRotate={variant === 'hero'}
        autoRotateSpeed={0.6}
        screenSpacePanning
      />
      <ToolBinding variant={variant} />
      <CameraRig modelRef={modelRef} margin={variant === 'hero' ? 0.95 : variant === 'patient' ? 1.0 : 1.08} />

      {variant === 'workspace' && showAxes && (
        <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
          <GizmoViewport axisColors={['#EF7272', '#43D9BA', '#38A9C4']} labelColor="#0B1118" />
        </GizmoHelper>
      )}
    </>
  );
}
