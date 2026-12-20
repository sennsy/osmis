"use client";

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface ScrollMarqueeProps {
  items: string[];
  direction?: 'left' | 'right';
  baseSpeed?: number;
}

/**
 * Full-bleed editorial horizontal ticker (inspired by noth.in)
 * that shifts velocity & direction smoothly with Lenis/native scroll speed.
 * Uses only transform (xPercent) and honors prefers-reduced-motion.
 */
export default function ScrollMarquee({
  items,
  direction = 'left',
  baseSpeed = 0.032,
}: ScrollMarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !trackRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const track = trackRef.current;
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const dirSign = direction === 'left' ? -1 : 1;

    let x = 0;
    let lastScrollY = window.scrollY;
    let velocity = 0;

    const speedFactor = isMobile ? baseSpeed * 0.55 : baseSpeed;

    const tick = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      // Smoothly blend instant scroll velocity
      velocity += (delta - velocity) * 0.14;
      const scrollBoost = Math.max(-2.6, Math.min(2.6, velocity * 0.028));

      // Move continuously + react dynamically to scroll direction & speed
      const step = dirSign * speedFactor - (isMobile ? scrollBoost * 0.45 : scrollBoost);
      x += step;

      // Seamless loop between -50% and 0%
      if (x <= -50) x += 50;
      if (x > 0) x -= 50;

      gsap.set(track, { xPercent: x });
    };

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [direction, baseSpeed]);

  const groupContent = (prefix: string) => (
    <div
      key={prefix}
      aria-hidden={prefix === 'dup'}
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
            gap: 'clamp(1.25rem, 3vw, 2.5rem)',
            paddingRight: 'clamp(1.25rem, 3vw, 2.5rem)',
            fontFamily: 'var(--font-mono)',
            fontSize: 'clamp(0.72rem, 1.05vw, 0.88rem)',
            fontWeight: 600,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: 'var(--text-color)',
            opacity: 0.62,
          }}
        >
          <span>{label}</span>
          <span
            aria-hidden="true"
            style={{
              width: '5px',
              height: '5px',
              borderRadius: '999px',
              backgroundColor: 'var(--osmis-yellow)',
              opacity: 0.85,
              flexShrink: 0,
            }}
          />
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-hidden="true"
      style={{
        width: '100%',
        overflow: 'hidden',
        borderTop: '1px dashed var(--sketch-line)',
        borderBottom: '1px dashed var(--sketch-line)',
        padding: 'clamp(0.9rem, 1.8vw, 1.25rem) 0',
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
          willChange: 'transform',
        }}
      >
        {groupContent('orig-1')}
        {groupContent('orig-2')}
        {groupContent('dup-1')}
        {groupContent('dup-2')}
      </div>
    </div>
  );
}
