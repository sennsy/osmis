"use client";

import React, { useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';

const SESSION_KEY = 'osmis_preloader_shown';

export default function Preloader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  useLayoutEffect(() => {
    if (typeof window === 'undefined' || startedRef.current) return;

    const markDone = () => {
      window.__osmisPreloaderDone = true;
      window.dispatchEvent(new CustomEvent('osmis:preloader-done'));
    };

    if (pathname?.startsWith('/backroom')) {
      markDone();
      return;
    }

    const alreadyShown = sessionStorage.getItem(SESSION_KEY) === '1';
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (alreadyShown || prefersReducedMotion) {
      markDone();
      return;
    }

    startedRef.current = true;
    sessionStorage.setItem(SESSION_KEY, '1');
    setVisible(true);
  }, [pathname]);

  useLayoutEffect(() => {
    if (!visible || !overlayRef.current) return;

    const lenis = window.__lenis;
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const counter = { value: 0 };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          document.body.style.overflow = prevOverflow;
          window.__lenis?.start();
          setVisible(false);
        },
      });

      if (logoRef.current) {
        tl.from(
          logoRef.current,
          {
            opacity: 0,
            y: 16,
            scale: 0.94,
            duration: 0.45,
            ease: 'power3.out',
          },
          0
        );
      }

      tl.to(
        counter,
        {
          value: 100,
          duration: 1.05,
          ease: 'power2.out',
          onUpdate: () => {
            if (counterRef.current) {
              const rounded = Math.round(counter.value);
              counterRef.current.textContent = String(rounded).padStart(3, '0');
            }
          },
        },
        0.05
      );

      if (progressRef.current) {
        tl.fromTo(
          progressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.05,
            ease: 'power2.out',
          },
          0.05
        );
      }

      tl.call(
        () => {
          window.__osmisPreloaderDone = true;
          window.dispatchEvent(new CustomEvent('osmis:preloader-done'));
        },
        [],
        1.12
      );

      if (logoRef.current && counterRef.current) {
        tl.to(
          [logoRef.current, counterRef.current],
          {
            y: -24,
            opacity: 0,
            duration: 0.4,
            ease: 'power3.in',
          },
          1.12
        );
      }

      if (overlayRef.current) {
        tl.to(
          overlayRef.current,
          {
            clipPath: 'inset(0% 0% 100% 0%)',
            duration: 0.72,
            ease: 'expo.inOut',
          },
          1.18
        );
      }
    }, overlayRef);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.__lenis?.start();
      ctx.revert();
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: '#0b0f19',
        color: '#f5f5f0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1.25rem',
        clipPath: 'inset(0% 0% 0% 0%)',
        willChange: 'clip-path, transform, opacity',
        pointerEvents: 'all',
      }}
    >
      <img
        ref={logoRef}
        src="/logo_utama.png"
        alt="OSMIS"
        width={92}
        height={98}
        decoding="async"
        style={{
          width: '92px',
          height: '98px',
          objectFit: 'contain',
          willChange: 'transform, opacity',
        }}
      />
      <span
        ref={counterRef}
        className="mono-font"
        style={{
          fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)',
          fontWeight: 600,
          letterSpacing: '0.24em',
          fontVariantNumeric: 'tabular-nums',
          willChange: 'transform, opacity',
        }}
      >
        000
      </span>
      <div
        style={{
          width: 'min(180px, 48vw)',
          height: '1px',
          backgroundColor: 'rgba(245, 245, 240, 0.16)',
          overflow: 'hidden',
        }}
      >
        <div
          ref={progressRef}
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: '#f5f5f0',
            transformOrigin: 'left center',
            transform: 'scaleX(0)',
            willChange: 'transform',
          }}
        />
      </div>
    </div>
  );
}
