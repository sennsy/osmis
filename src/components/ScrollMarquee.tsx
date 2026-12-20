"use client";

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface ScrollMarqueeProps {
  items: string[];
  direction?: 'left' | 'right';
  baseSpeed?: number;
  variant?: 'mono' | 'editorial' | 'outline';
}

/**
 * High-performance (60fps) full-bleed scroll-velocity marquee banner:
 * - Reads shared Lenis velocity (zero layout/scrollY reads per frame)
 * - Writes direct translate3d transform (zero gsap.set allocation per tick)
 * - Pauses automatically via IntersectionObserver when scrolled off-screen
 * - Supports mono / editorial / outline typographic variants
 */
export default function ScrollMarquee({
  items,
  direction = 'left',
  baseSpeed = 0.036,
  variant = 'mono',
}: ScrollMarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
    let isVisible = false;
    let running = false;

    const tick = () => {
      const targetVel = window.__osmisScrollVelocity || 0;
      smoothVel += (targetVel - smoothVel) * 0.14;
      const boost = Math.max(-0.45, Math.min(0.45, smoothVel * 0.008));

      x += dirSign * speedFactor - (isMobile ? boost * 0.45 : boost);
      if (x <= -50) x += 50;
      if (x > 0) x -= 50;

      track.style.transform = `translate3d(${x.toFixed(3)}%, 0, 0)`;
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

    // Pause ticker completely when marquee is outside viewport (critical for low-end devices)
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) start();
        else stop();
      },
      { rootMargin: '100px 0px' }
    );
    io.observe(root);

    return () => {
      io.disconnect();
      stop();
    };
  }, [direction, baseSpeed]);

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
      style={{
        width: '100%',
        overflow: 'hidden',
        borderTop: '1px dashed var(--sketch-line)',
        borderBottom: '1px dashed var(--sketch-line)',
        padding:
          variant === 'outline'
            ? 'clamp(1.2rem, 2.4vw, 1.85rem) 0'
            : 'clamp(0.9rem, 1.8vw, 1.35rem) 0',
        userSelect: 'none',
        position: 'relative',
        zIndex: 2,
        contain: 'layout style paint',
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
