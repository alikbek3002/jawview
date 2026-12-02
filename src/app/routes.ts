import { lazy, type ComponentType } from 'react';

/**
 * Lazy route chunks + preloading. On a weak laptop a lazy chunk can take seconds:
 * a click must not look like "nothing happened". Buttons that navigate to a heavy
 * route await `preloadRoute` while showing a spinner, and all chunks are prefetched
 * when the app is idle (they are local files — nothing leaves the machine).
 */
type Loader = () => Promise<{ default: ComponentType }>;

export const ROUTE_LOADERS = {
  '/': () => import('@/pages/LandingPage/LandingPage'),
  '/dashboard': () => import('@/pages/DashboardPage/DashboardPage'),
  '/workspace': () => import('@/pages/WorkspacePage/WorkspacePage'),
  '/cases': () => import('@/pages/CasesPage/CasesPage'),
  '/patient': () => import('@/pages/PatientPage/PatientPage'),
  '/settings': () => import('@/pages/SettingsPage/SettingsPage'),
  '/xray': () => import('@/pages/XrayPage/XrayPage'),
} satisfies Record<string, Loader>;

export type RoutePath = keyof typeof ROUTE_LOADERS;

export const LazyPages = {
  Landing: lazy(ROUTE_LOADERS['/']),
  Dashboard: lazy(ROUTE_LOADERS['/dashboard']),
  Workspace: lazy(ROUTE_LOADERS['/workspace']),
  Cases: lazy(ROUTE_LOADERS['/cases']),
  Patient: lazy(ROUTE_LOADERS['/patient']),
  Settings: lazy(ROUTE_LOADERS['/settings']),
  Xray: lazy(ROUTE_LOADERS['/xray']),
};

export function preloadRoute(path: RoutePath): Promise<unknown> {
  // the 3D scene is its own chunk; these routes need it
  const scene = path === '/workspace' || path === '/patient' || path === '/xray' ? import('@/features/viewer3d/JawScene') : null;
  return Promise.all([ROUTE_LOADERS[path](), scene]).catch(() => undefined);
}

let prefetched = false;
/** Prefetch every route chunk once the app is idle. */
export function prefetchRoutesWhenIdle() {
  if (prefetched || typeof window === 'undefined') return;
  prefetched = true;
  const run = () => {
    for (const p of Object.keys(ROUTE_LOADERS) as RoutePath[]) void preloadRoute(p);
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 4000 });
  else window.setTimeout(run, 2500);
}
