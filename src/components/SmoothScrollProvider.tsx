"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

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
    __osmisPreloaderDone?: boolean;
  }
}

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Keep native scrolling inside backroom admin pages
    if (pathname?.startsWith('/backroom')) {
      setLenis(null);
      window.__lenis = null;
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setLenis(null);
      window.__lenis = null;
      return;
    }

    const isMobile = window.matchMedia('(max-width: 767px)').matches;

    const instance = new Lenis({
      duration: isMobile ? 0.9 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1.5,
    });

    instance.on('scroll', ScrollTrigger.update);

    const rafUpdate = (time: number) => {
      instance.raf(time * 1000);
    };

    gsap.ticker.add(rafUpdate);
    gsap.ticker.lagSmoothing(0);

    setLenis(instance);
    window.__lenis = instance;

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
      instance.scrollTo(targetEl, { duration: isMobile ? 0.85 : 1.15 });
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', hash);
      }
    };

    document.addEventListener('click', handleAnchorClick);

    // Handle initial hash scroll on mount when arriving from another page
    const initialHash = window.location.hash;
    let hashTimer: ReturnType<typeof setTimeout> | undefined;
    if (initialHash && initialHash.length > 1) {
      hashTimer = setTimeout(() => {
        const el = document.getElementById(initialHash.slice(1));
        if (el) {
          instance.scrollTo(el, { duration: isMobile ? 0.85 : 1.15 });
        }
      }, 150);
    }

    const handleResize = () => ScrollTrigger.refresh();
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (hashTimer) clearTimeout(hashTimer);
      document.removeEventListener('click', handleAnchorClick);
      window.removeEventListener('resize', handleResize);
      gsap.ticker.remove(rafUpdate);
      instance.off('scroll', ScrollTrigger.update);
      instance.destroy();
      window.__lenis = null;
      setLenis(null);
    };
  }, [pathname]);

  return (
    <SmoothScrollContext.Provider value={{ lenis }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
