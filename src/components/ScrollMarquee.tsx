"use client";

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  computeVelocitySkew,
  getLenisVelocity,
  SCROLL_MOTION_DEFAULTS,
} from '../lib/scrollMotion';

gsap.registerPlugin(ScrollTrigger);

export interface GiantMarqueeRow {
  items: string[];
  direction?: 'left' | 'right';
  style?: 'solid' | 'outline' | 'mixed';
}

interface ScrollMarqueeProps {
  items?: string[];
  rows?: GiantMarqueeRow[];
  direction?: 'left' | 'right';
  baseSpeed?: number;
  variant?: 'mono' | 'editorial' | 'outline' | 'giant';
  className?: string;
}

/**
 * High-performance (60fps) scroll-driven marquee inspired by noth.in:
 * - Reads shared Lenis velocity (zero layout/scrollY reads per frame)
 * - Adds smooth velocity-based skewX (±6° desktop, ±3° mobile)
 * - `variant="giant"` renders 2–3 colossal rows (clamp(4rem, 14vw, 14rem))
 *   scrubbed directly by ScrollTrigger (`xPercent ±30%`, scrub: 1) in opposing directions
 * - Strictly honors `prefers-reduced-motion` and pauses ticker when off-screen
 */
export default function ScrollMarquee({
  items = [],
  rows,
  direction = 'left',
  baseSpeed = 0.036,
  variant = 'mono',
  className,
}: ScrollMarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rowSkewRefs = useRef<(HTMLDivElement | null)[]>([]);

  // ─── GIANT SCROLL-CONTROLLED MULTI-ROW MARQUEE ───
  useEffect(() => {
    if (variant !== 'giant') return;
    const root = rootRef.current;
    if (!root || typeof window === 'undefined') return;

    const activeRows = rows && rows.length > 0 ? rows : [{ items, direction, style: 'mixed' as const }];

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const setupGiant = (isMobile: boolean) => {
        const xAmp = isMobile ? 15 : 30;

        activeRows.forEach((row, rIdx) => {
          const trackEl = rowRefs.current[rIdx];
          if (!trackEl) return;
          const dir = row.direction ?? (rIdx % 2 === 0 ? 'left' : 'right');
          const startX = dir === 'left' ? 4 : -xAmp - 4;
          const endX = dir === 'left' ? -xAmp : 4;

          gsap.fromTo(
            trackEl,
            { xPercent: startX, force3D: true },
            {
              xPercent: endX,
              force3D: true,
              ease: 'none',
              scrollTrigger: {
                trigger: root,
                start: 'top bottom',
                end: 'bottom top',
                scrub: SCROLL_MOTION_DEFAULTS.scrub,
                invalidateOnRefresh: true,
                onToggle: (self) => {
                  trackEl.style.willChange = self.isActive ? 'transform' : 'auto';
                },
              },
            }
          );
        });

        // Velocity-driven skewX ±6° (paused when off-screen, zero style writes when idle)
        let smoothSkew = 0;
        let lastAppliedSkew = 0;
        let running = false;

        const tickSkew = () => {
          const targetSkew = computeVelocitySkew(
            getLenisVelocity(),
            SCROLL_MOTION_DEFAULTS.maxSkewDeg,
            isMobile
          );
          if (targetSkew === 0 && lastAppliedSkew === 0 && Math.abs(smoothSkew) < 0.02) {
            return;
          }
          smoothSkew += (targetSkew - smoothSkew) * 0.16;
          const applied = Math.abs(smoothSkew) < 0.02 && targetSkew === 0 ? 0 : smoothSkew;
          const rounded = Math.round(applied * 100) / 100;
          if (rounded === lastAppliedSkew) return;
          lastAppliedSkew = rounded;

          for (let i = 0; i < rowSkewRefs.current.length; i++) {
            const el = rowSkewRefs.current[i];
            if (!el) continue;
            const sign = i % 2 === 0 ? -1 : 1;
            el.style.transform =
              rounded === 0 ? 'translateZ(0)' : `skewX(${(rounded * sign).toFixed(2)}deg) translateZ(0)`;
          }
        };

        const start = () => {
          if (!running) {
            running = true;
            gsap.ticker.add(tickSkew);
          }
        };

        const stop = () => {
          if (running) {
            running = false;
            gsap.ticker.remove(tickSkew);
          }
        };

        const io = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) start();
            else stop();
          },
          { rootMargin: '120px 0px' }
        );
        io.observe(root);

        return () => {
          io.disconnect();
          stop();
        };
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => setupGiant(false));
      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => setupGiant(true));
    }, rootRef);

    return () => ctx.revert();
  }, [variant, rows, items, direction]);

  // ─── STANDARD VELOCITY MARQUEE (mono / editorial / outline) ───
  useEffect(() => {
    if (variant === 'giant') return;
    if (typeof window === 'undefined' || !trackRef.current || !rootRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const root = rootRef.current;
    const track = trackRef.current;
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const dirSign = direction === 'left' ? -1 : 1;
    const speedFactor = isMobile ? baseSpeed * 0.6 : baseSpeed;

    let x = direction === 'left' ? 0 : -25;
    let smoothVel = 0;
    let smoothSkew = 0;
    let running = false;

    const tick = () => {
      const targetVel = getLenisVelocity();
      smoothVel += (targetVel - smoothVel) * 0.14;
      const boost = Math.max(-0.45, Math.min(0.45, smoothVel * 0.008));

      const targetSkew = computeVelocitySkew(
        targetVel,
        SCROLL_MOTION_DEFAULTS.maxSkewDeg,
        isMobile
      );
      smoothSkew += (targetSkew - smoothSkew) * 0.14;
      const appliedSkew = Math.abs(smoothSkew) < 0.02 ? 0 : smoothSkew;

      x += dirSign * speedFactor - (isMobile ? boost * 0.45 : boost);
      if (x <= -50) x += 50;
      if (x > 0) x -= 50;

      track.style.transform = `translate3d(${x.toFixed(3)}%, 0, 0) skewX(${(appliedSkew * dirSign).toFixed(2)}deg)`;
    };

    const start = () => {
      if (!running) {
        running = true;
        gsap.ticker.add(tick);
      }
    };

    const stop = () => {
      if (running) {
        running = false;
        gsap.ticker.remove(tick);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) start();
        else stop();
      },
      { rootMargin: '100px 0px' }
    );
    io.observe(root);

    return () => {
      io.disconnect();
      stop();
    };
  }, [variant, direction, baseSpeed]);

  if (variant === 'giant') {
    const activeRows: GiantMarqueeRow[] =
      rows && rows.length > 0 ? rows : [{ items, direction, style: 'mixed' }];

    return (
      <section
        ref={rootRef}
        aria-hidden="true"
        className={className}
        style={{
          width: '100%',
          overflowX: 'clip',
          overflowY: 'visible',
          padding: 'clamp(2.5rem, 5vw, 4.75rem) 0',
          borderTop: '1px dashed var(--sketch-line)',
          borderBottom: '1px dashed var(--sketch-line)',
          userSelect: 'none',
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 'clamp(0.35rem, 1vw, 0.85rem)',
        }}
      >
        {activeRows.map((row, rIdx) => {
          const repeated = [...row.items, ...row.items, ...row.items];
          const rowStyle = row.style ?? (rIdx % 2 === 0 ? 'mixed' : 'outline');

          return (
            <div
              key={rIdx}
              style={{
                width: '100%',
                padding: '0.08em 0',
                lineHeight: 1.18,
              }}
            >
              <div
                ref={(el) => {
                  rowRefs.current[rIdx] = el;
                }}
                style={{
                  display: 'flex',
                  width: 'max-content',
                  transform: 'translate3d(0, 0, 0)',
                }}
              >
                <div
                  ref={(el) => {
                    rowSkewRefs.current[rIdx] = el;
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    whiteSpace: 'nowrap',
                    transformOrigin: 'center center',
                    transform: 'skewX(0deg) translateZ(0)',
                  }}
                >
                  {repeated.map((word, wIdx) => {
                    const isOutline =
                      rowStyle === 'outline' ||
                      (rowStyle === 'mixed' && wIdx % 2 === 1);

                    return (
                      <span
                        key={`${rIdx}-${wIdx}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 'clamp(1.25rem, 3vw, 2.75rem)',
                          paddingRight: 'clamp(1.25rem, 3vw, 2.75rem)',
                          fontFamily: 'var(--font-display)',
                          fontSize: 'clamp(4rem, 14vw, 14rem)',
                          fontWeight: 800,
                          fontStyle: isOutline ? 'italic' : 'normal',
                          letterSpacing: '-0.03em',
                          textTransform: 'uppercase',
                          lineHeight: 1.16,
                          color: isOutline ? 'transparent' : 'var(--osmis-green)',
                          WebkitTextStroke: isOutline
                            ? '1.6px var(--osmis-green)'
                            : undefined,
                          opacity: isOutline ? 0.34 : 0.2,
                        }}
                      >
                        <span>{word}</span>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 'clamp(0.45rem, 1vw, 0.9rem)',
                            height: 'clamp(0.45rem, 1vw, 0.9rem)',
                            transform: 'rotate(45deg)',
                            backgroundColor: 'var(--osmis-yellow)',
                            opacity: 0.55,
                            flexShrink: 0,
                          }}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </section>
    );
  }

  const itemStyle: React.CSSProperties =
    variant === 'outline'
      ? {
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(1.65rem, 3.6vw, 3rem)',
          fontWeight: 700,
          fontStyle: 'italic',
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          color: 'transparent',
          WebkitTextStroke: '1px var(--osmis-green)',
          opacity: 0.48,
          lineHeight: 1.1,
        }
      : variant === 'editorial'
        ? {
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.15rem, 2.2vw, 1.85rem)',
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--osmis-green)',
            opacity: 0.65,
            lineHeight: 1.2,
          }
        : {
            fontFamily: 'var(--font-mono)',
            fontSize: 'clamp(0.72rem, 1.05vw, 0.9rem)',
            fontWeight: 600,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: 'var(--text-color)',
            opacity: 0.65,
            lineHeight: 1.2,
          };

  const renderGroup = (prefix: string) => (
    <div
      key={prefix}
      aria-hidden={prefix !== 'orig-1'}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        whiteSpace: 'nowrap',
      }}
    >
      {items.map((label, idx) => (
        <span
          key={`${prefix}-${idx}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: variant === 'outline' ? 'clamp(1.75rem, 3.5vw, 3.25rem)' : 'clamp(1.25rem, 2.8vw, 2.5rem)',
            paddingRight: variant === 'outline' ? 'clamp(1.75rem, 3.5vw, 3.25rem)' : 'clamp(1.25rem, 2.8vw, 2.5rem)',
            ...itemStyle,
          }}
        >
          <span>{label}</span>
          <span
            aria-hidden="true"
            style={{
              width: variant === 'outline' ? '8px' : '5px',
              height: variant === 'outline' ? '8px' : '5px',
              borderRadius: variant === 'editorial' ? '1px' : '999px',
              transform: variant === 'editorial' ? 'rotate(45deg)' : undefined,
              backgroundColor: 'var(--osmis-yellow)',
              opacity: variant === 'outline' ? 0.65 : 0.85,
              flexShrink: 0,
            }}
          />
        </span>
      ))}
    </div>
  );

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className={className}
      style={{
        width: '100%',
        overflowX: 'clip',
        overflowY: 'visible',
        borderTop: '1px dashed var(--sketch-line)',
        borderBottom: '1px dashed var(--sketch-line)',
        padding:
          variant === 'outline'
            ? 'clamp(1.2rem, 2.4vw, 1.85rem) 0'
            : 'clamp(0.9rem, 1.8vw, 1.35rem) 0',
        userSelect: 'none',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div
        ref={trackRef}
        style={{
          display: 'flex',
          width: 'max-content',
          transform: 'translate3d(0%, 0, 0)',
          willChange: 'transform',
        }}
      >
        {renderGroup('orig-1')}
        {renderGroup('orig-2')}
        {renderGroup('dup-1')}
        {renderGroup('dup-2')}
      </div>
    </div>
  );
}
