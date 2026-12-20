import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const SCROLL_MOTION_DEFAULTS = {
  scrub: true as boolean | number,
  revealDuration: 1.2,
  revealEase: 'power3.out',
  maxSkewDeg: 6,
  mobileAmplitude: 0.5,
} as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 767px)').matches;
}

export function getLenisVelocity(): number {
  if (typeof window === 'undefined') return 0;
  return typeof window.__osmisScrollVelocity === 'number'
    ? window.__osmisScrollVelocity
    : 0;
}

/**
 * Converts live Lenis scroll velocity into a clamped skewX angle (±6° desktop, ±3° mobile).
 */
export function computeVelocitySkew(
  velocity: number,
  maxDeg: number = SCROLL_MOTION_DEFAULTS.maxSkewDeg,
  isMobile: boolean = false
): number {
  const effectiveMax = isMobile ? maxDeg * 0.5 : maxDeg;
  // Typical Lenis wheel velocities peak around 15–45; map smoothly to ±maxDeg
  return clamp(velocity * 0.18, -effectiveMax, effectiveMax);
}

/**
 * Automatically binds scroll-driven vertical depth parallax to every `[data-speed]` element.
 * - Valid speed range: 0.6 (far/slow) → 1.8 (near/fast).
 * - Only animates GPU `transform` (y / translate3d).
 * - Manages `will-change: transform` dynamically and clears it when inactive.
 */
export function bindDataSpeedElements(
  root: ParentNode,
  isMobile: boolean,
  wired: WeakSet<Element>,
  triggersOut?: ScrollTrigger[]
): number {
  const nodes = root.querySelectorAll<HTMLElement>('[data-speed]');
  let count = 0;

  nodes.forEach((el) => {
    if (wired.has(el)) return;
    // Skip elements explicitly managed by a custom section timeline (e.g. Hero scrub)
    if (el.hasAttribute('data-speed-manual')) return;

    const raw = parseFloat(el.getAttribute('data-speed') || '1');
    if (Number.isNaN(raw)) return;

    const speed = clamp(raw, 0.6, 1.8);
    const delta = speed - 1;
    if (Math.abs(delta) < 0.02) return;

    wired.add(el);
    count++;

    const amp = isMobile ? SCROLL_MOTION_DEFAULTS.mobileAmplitude : 1;
    // Maps 0.6 → ±144px, 1.8 → ±288px (travel 288–576px, clearly felt ±200–400px depth band)
    const distance = clamp(Math.abs(delta) * 420, 120, 360) * amp;
    const sign = delta > 0 ? 1 : -1;
    const fromY = sign * distance;
    const toY = -sign * distance;

    const triggerTarget =
      el.closest('section, [data-speed-trigger]') || el.parentElement || el;

    const tween = gsap.fromTo(
      el,
      { y: fromY, force3D: true },
      {
        y: toY,
        force3D: true,
        ease: 'none',
        scrollTrigger: {
          trigger: triggerTarget,
          start: 'top bottom',
          end: 'bottom top',
          scrub: SCROLL_MOTION_DEFAULTS.scrub,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            el.style.willChange = self.isActive ? 'transform' : 'auto';
          },
        },
      }
    );

    if (tween.scrollTrigger && triggersOut) {
      triggersOut.push(tween.scrollTrigger);
    }
  });

  return count;
}

/**
 * Deterministic pseudo-random helper so SSR/CSR & repeated mounts get varied but stable scatter vectors.
 */
function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export interface WordSplitResult {
  words: HTMLSpanElement[];
  revert: () => void;
}

/**
 * Safely splits an element's plain text into inline-block word spans for scatter-fly reveals.
 * Preserves accessibility via `aria-label` on host and `aria-hidden` on decorative spans.
 */
export function splitWordsIntoSpans(el: HTMLElement): WordSplitResult | null {
  if (el.dataset.wordsSplit === 'true') {
    const existing = Array.from(el.querySelectorAll<HTMLSpanElement>('[data-fly-word]'));
    return {
      words: existing,
      revert: () => {
        if (el.dataset.originalText) {
          el.textContent = el.dataset.originalText;
        }
        delete el.dataset.wordsSplit;
        delete el.dataset.originalText;
        el.removeAttribute('aria-label');
      },
    };
  }

  const rawText = (el.textContent || '').trim();
  if (!rawText) return null;

  el.dataset.originalText = rawText;
  el.dataset.wordsSplit = 'true';
  el.setAttribute('aria-label', rawText);

  const tokens = rawText.split(/\s+/);
  const words: HTMLSpanElement[] = [];

  el.textContent = '';
  tokens.forEach((token, idx) => {
    const span = document.createElement('span');
    span.textContent = token;
    span.setAttribute('data-fly-word', String(idx));
    span.setAttribute('aria-hidden', 'true');
    span.style.display = 'inline-block';
    span.style.transformOrigin = '50% 60%';
    el.appendChild(span);
    words.push(span);

    if (idx < tokens.length - 1) {
      el.appendChild(document.createTextNode(' '));
    }
  });

  return {
    words,
    revert: () => {
      if (el.dataset.originalText) {
        el.textContent = el.dataset.originalText;
      }
      delete el.dataset.wordsSplit;
      delete el.dataset.originalText;
      el.removeAttribute('aria-label');
    },
  };
}

/**
 * Binds a scrub-driven flying word reveal:
 * Each word enters from scattered directions (x ±200px, y 120px, rotate ±10°, opacity 0)
 * and locks crisply into place (stagger 0.06, scrub 1, power3.out).
 */
export function bindWordScatterReveal(
  el: HTMLElement,
  isMobile: boolean,
  triggersOut?: ScrollTrigger[],
  options?: {
    trigger?: Element;
    start?: string;
    end?: string;
    seedOffset?: number;
  }
): (() => void) | null {
  const split = splitWordsIntoSpans(el);
  if (!split || split.words.length === 0) return null;

  const amp = isMobile ? SCROLL_MOTION_DEFAULTS.mobileAmplitude : 1;
  const seedBase = options?.seedOffset ?? 1;

  const tween = gsap.fromTo(
    split.words,
    {
      x: (i: number) => {
        const dir = seededUnit(i + seedBase * 7) * 2 - 1;
        return Math.round(dir * 200 * amp);
      },
      y: () => Math.round(120 * amp),
      rotate: (i: number) => {
        if (isMobile) return 0;
        const dir = seededUnit(i + seedBase * 19 + 3) * 2 - 1;
        return Number((dir * 10).toFixed(2));
      },
      opacity: 0,
      force3D: true,
    },
    {
      x: 0,
      y: 0,
      rotate: 0,
      opacity: 1,
      duration: SCROLL_MOTION_DEFAULTS.revealDuration,
      stagger: 0.06,
      ease: SCROLL_MOTION_DEFAULTS.revealEase,
      force3D: true,
      scrollTrigger: {
        trigger: options?.trigger || el.closest('section') || el,
        start: options?.start || 'top 92%',
        end: options?.end || 'top 42%',
        scrub: SCROLL_MOTION_DEFAULTS.scrub,
        onToggle: (self) => {
          split.words.forEach((w) => {
            w.style.willChange = self.isActive ? 'transform, opacity' : 'auto';
          });
        },
      },
    }
  );

  if (tween.scrollTrigger && triggersOut) {
    triggersOut.push(tween.scrollTrigger);
  }

  return () => {
    tween.scrollTrigger?.kill();
    tween.kill();
    split.revert();
  };
}
