/**
 * Признак десктоп-сборки (Electron). preload кладёт в окно `jawviewDesktop`;
 * в веб-версии его нет. Код приложения общий — отличается только стартовый экран
 * и пара подписей.
 */
interface DesktopInfo {
  isDesktop: true;
  platform: string;
  versions: { electron: string; chrome: string };
  /** OS language (BCP 47), used to pick the interface language on first start */
  locale?: string;
}

export const desktop: DesktopInfo | null =
  (globalThis as unknown as { jawviewDesktop?: DesktopInfo }).jawviewDesktop ?? null;

export const isDesktop = desktop !== null;
