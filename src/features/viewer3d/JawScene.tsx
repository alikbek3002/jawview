// STUB — replaced by the viewer3d agent. Props are the contract.
export interface JawSceneProps {
  /** workspace: full tools; patient: touch-first, simplified; hero: landing, auto-rotate, no wheel capture */
  variant?: 'workspace' | 'patient' | 'hero';
  className?: string;
}
export function JawScene({ className = '' }: JawSceneProps) {
  return <div data-testid="jaw-canvas" className={`bg-bg-2 ${className}`} />;
}
export default JawScene;
