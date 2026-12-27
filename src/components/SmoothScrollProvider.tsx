"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MOBILE_QUERY, isV5ReducedMotion } from '../lib/v5-config';

gsap.registerPlugin(ScrollTrigger);
gsap.config({ force3D: true, nullTargetWarn: false });
ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });

interface SmoothScrollContextValue {
  lenis: Lenis | null;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({ lenis: null });

export function useLenis() {
  return useContext(SmoothScrollContext);
}

declare global {
  interface Window {
    __lenis?: Lenis | null;
    __osmisScrollVelocity?: number;
    __osmisLowEnd?: boolean;
  }
}

export function detectLowEndDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
  const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
  const isSmallScreen = window.matchMedia('(max-width: 767px)').matches;
  return lowCores || lowMem || isSmallScreen;
}

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isLowEnd = detectLowEndDevice();
    window.__osmisLowEnd = isLowEnd;
    if (isLowEnd) {
      document.documentElement.setAttribute('data-perf', 'lite');
    } else {
      document.documentElement.removeAttribute('data-perf');
    }

    // Keep native scrolling inside backroom admin pages
    if (pathname?.startsWith('/backroom') || pathname?.startsWith('/v2')) {
      setLenis(null);
      window.__lenis = null;
      window.__osmisScrollVelocity = 0;
      return;
    }

    const isHome = pathname === '/';
    const prefersReducedMotion = isV5ReducedMotion();
    if (prefersReducedMotion) {
      setLenis(null);
      window.__lenis = null;
      window.__osmisScrollVelocity = 0;
      return;
    }

    const isMobileV5 = window.matchMedia(MOBILE_QUERY).matches;
    // On "/" mobile path, #v5m-scroller handles native mandatory snap; turn off Lenis completely
    if (isHome && isMobileV5) {
      setLenis(null);
      window.__lenis = null;
      window.__osmisScrollVelocity = 0;
      return;
    }

    const isMobile = isMobileV5;

    const instance = new Lenis({
      duration: isLowEnd ? 0.8 : 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !isHome,
      wheelMultiplier: isLowEnd ? 1 : 0.95,
      syncTouch: false,
      touchMultiplier: 1.4,
    });

    // Expose live Lenis scroll velocity so marquees never read layout/scrollY per frame
    const onLenisScroll = (e: { velocity?: number }) => {
      const rawV = typeof e.velocity === 'number' ? e.velocity : 0;
      window.__osmisScrollVelocity = Math.abs(rawV) < 0.01 ? 0 : rawV;
      ScrollTrigger.update();
    };

    instance.on('scroll', onLenisScroll);

    const rafUpdate = (time: number) => {
      instance.raf(time * 1000);
    };

    gsap.ticker.add(rafUpdate);
    gsap.ticker.lagSmoothing(0);

    setLenis(instance);
    window.__lenis = instance;
    window.__osmisScrollVelocity = 0;

    // Support anchor links (#history, #organization, #divisions, #gallery, #features) with Lenis
    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href) return;

      let hash = '';
      if (href.startsWith('#') && href.length > 1) {
        hash = href;
      } else if (href.startsWith('/#') && pathname === '/' && href.length > 2) {
        hash = href.slice(1);
      } else {
        return;
      }

      const targetEl = document.getElementById(hash.slice(1));
      if (!targetEl) return;

      event.preventDefault();
      if (pathname === '/' && window.__v5GoTo) {
        window.__v5GoTo(hash.slice(1));
      } else {
        instance.scrollTo(targetEl, { duration: isMobile ? 0.8 : 1.05 });
      }
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', hash);
      }
    };

    document.addEventListener('click', handleAnchorClick);

    const initialHash = window.location.hash;
    let hashTimer: ReturnType<typeof setTimeout> | undefined;
    if (initialHash && initialHash.length > 1) {
      hashTimer = setTimeout(() => {
        const el = document.getElementById(initialHash.slice(1));
        if (el) {
          instance.scrollTo(el, { duration: isMobile ? 0.8 : 1.05 });
        }
      }, 150);
    }

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (hashTimer) clearTimeout(hashTimer);
      if (resizeTimer) clearTimeout(resizeTimer);
      document.removeEventListener('click', handleAnchorClick);
      window.removeEventListener('resize', handleResize);
      gsap.ticker.remove(rafUpdate);
      instance.off('scroll', onLenisScroll);
      instance.destroy();
      window.__lenis = null;
      window.__osmisScrollVelocity = 0;
      setLenis(null);
    };
  }, [pathname]);

  return (
    <SmoothScrollContext.Provider value={{ lenis }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
