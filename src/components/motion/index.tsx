import {
  createElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

/**
 * Motion primitives. Everything here is CSS-driven (transform / opacity / filter run off
 * the main thread); JS only flips attributes or writes one CSS variable on one element.
 * All of it respects prefers-reduced-motion (see index.css).
 */

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/* ---------- scroll reveal ---------- */

let observer: IntersectionObserver | null = null;
function revealObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          (e.target as HTMLElement).dataset.reveal = 'in';
          observer?.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  return observer;
}

type RevealProps<T extends ElementType> = {
  as?: T;
  /** position in a group: delays the reveal by i × 70 ms */
  i?: number;
  children?: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, 'children'> &
  Record<string, unknown>;

/** Rises into place (blur → sharp) the first time it scrolls into view. */
export function Reveal<T extends ElementType = 'div'>({ as, i = 0, style, children, ...rest }: RevealProps<T>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = revealObserver();
    if (!io) {
      el.dataset.reveal = 'in';
      return;
    }
    io.observe(el);
    return () => io.unobserve(el);
  }, []);
  return createElement(
    as ?? 'div',
    { ref, 'data-reveal': '', style: { ...(style as CSSProperties), '--i': i } as CSSProperties, ...rest },
    children,
  );
}

/* ---------- pointer spotlight ---------- */

/** onPointerMove for `.card-interactive`: the light follows the pointer. */
export function spotlight(e: ReactPointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - r.left}px`);
  el.style.setProperty('--my', `${e.clientY - r.top}px`);
}

/* ---------- numbers ---------- */

/** Counts up to `value` once visible (ease-out, ~1.2 s). Reduced motion: shows the value. */
export function CountUp({ value, duration = 1200, className, format }: { value: number; duration?: number; className?: string; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(value);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - t0) / duration);
          const k = 1 - Math.pow(1 - t, 4);
          setShown(Math.round(value * k));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return (
    <span ref={ref} className={`tabular ${className ?? ''}`}>
      {format ? format(shown) : shown}
    </span>
  );
}

/* ---------- split headline ---------- */

/** Words rise in one after another (blur → sharp). The full text stays readable to screen readers. */
export function SplitWords({ text, className, wordClassName = '', baseDelay = 0, step = 55 }: { text: string; className?: string; wordClassName?: string; baseDelay?: number; step?: number }) {
  const words = text.split(/(\s+)/);
  let n = 0;
  return (
    <span className={className} aria-label={text}>
      {words.map((w, idx) =>
        /^\s+$/.test(w) ? (
          w
        ) : (
          <span
            key={idx}
            aria-hidden
            className={`jv-word inline-block ${wordClassName}`}
            style={{ animationDelay: `${baseDelay + n++ * step}ms` }}
          >
            {w}
          </span>
        ),
      )}
    </span>
  );
}

/* ---------- scroll progress of a tall section ---------- */

/**
 * Progress 0…1 of scrolling through `ref` (0 when its top reaches the viewport top,
 * 1 when its bottom reaches the viewport bottom). Written to a CSS variable `--p` on the
 * element and passed to `onProgress` — no React re-render per frame.
 */
export function useScrollProgress<T extends HTMLElement>(onProgress?: (p: number) => void) {
  const ref = useRef<T>(null);
  const cb = useRef(onProgress);
  useEffect(() => {
    cb.current = onProgress;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total <= 0 ? 0 : Math.min(1, Math.max(0, -r.top / total));
      el.style.setProperty('--p', p.toFixed(4));
      cb.current?.(p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return ref;
}

/** True while the element is on screen (used to pause off-screen WebGL). */
export function useInView<T extends HTMLElement>(rootMargin = '200px') {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return { ref, inView };
}
