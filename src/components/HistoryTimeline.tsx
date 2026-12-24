"use client";

import React, { useMemo, useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from './LanguageProvider';
import { useOsmisData } from '../lib/storage';
import { CompleteShelfLandingPage } from '../shaders/landing-pages/LandingPages';
import '../shaders/threeui.css';
import styles from './HistoryTimeline.module.css';
import { toArabicNumerals } from '../utils/arabicNumerals';
import { bindWordScatterReveal } from '../lib/scrollMotion';

gsap.registerPlugin(ScrollTrigger);

export default function HistoryTimeline() {
  const { t, language } = useLanguage();
  const { data } = useOsmisData();
  const periods = data.periods;

  // Pastikan periode 2026–2027 (yang mengandung '2027') menjadi default & menampilkan foto utuh di dalam arsip
  const defaultIdx = useMemo(() => {
    const idx = periods.findIndex((p: any) => p.year?.includes('2027'));
    return idx >= 0 ? idx : Math.max(0, periods.length - 1);
  }, [periods]);

  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);
  const selectedIdxRef = useRef(defaultIdx);
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const yearBackdropRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedIdx(defaultIdx);
    selectedIdxRef.current = defaultIdx;
  }, [defaultIdx]);

  useEffect(() => {
    selectedIdxRef.current = selectedIdx;
  }, [selectedIdx]);

  // Sinkronisasi pemilihan buku, visibilitas viewport, & tema light/dark antara halaman utama dan iframe rak buku
  const isStageVisibleRef = useRef(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const postTheme = () => {
      const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const iframe = stageRef.current?.querySelector('iframe');
      iframe?.contentWindow?.postMessage({ type: 'osmis-shelf:theme', theme }, '*');
    };
    const postVisibility = (visible: boolean) => {
      const iframe = stageRef.current?.querySelector('iframe');
      iframe?.contentWindow?.postMessage({ type: 'osmis-shelf:visibility', visible }, '*');
    };
    const onMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'osmis-shelf:select' && typeof msg.index === 'number') {
        const maxStep = Math.max(0, periods.length - 1);
        const clamped = Math.max(0, Math.min(maxStep, Math.round(msg.index)));
        if (clamped !== selectedIdxRef.current) {
          selectedIdxRef.current = clamped;
          setSelectedIdx(clamped);
          window.dispatchEvent(new CustomEvent('v5:stepchange'));
        }
      } else if (msg.type === 'osmis-shelf:ready') {
        postTheme();
        postVisibility(isStageVisibleRef.current);
      }
    };
    window.addEventListener('message', onMessage);
    postTheme();
    const themeObserver = new MutationObserver(postTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let visObserver: IntersectionObserver | null = null;
    if (stageRef.current && 'IntersectionObserver' in window) {
      visObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isStageVisibleRef.current = entry.isIntersecting;
          postVisibility(entry.isIntersecting);
        },
        { rootMargin: '240px 0px' }
      );
      visObserver.observe(stageRef.current);
    }

    return () => {
      window.removeEventListener('message', onMessage);
      themeObserver.disconnect();
      visObserver?.disconnect();
    };
  }, [periods.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const maxStep = Math.max(0, periods.length - 1);
    window.__v5StepRegistry = window.__v5StepRegistry || {};
    window.__v5StepRegistry.history = {
      getStep: () => selectedIdxRef.current,
      getMaxStep: () => maxStep,
      setStep: (next: number) => {
        const clamped = Math.max(0, Math.min(maxStep, next));
        selectedIdxRef.current = clamped;
        setSelectedIdx(clamped);
        const iframe = stageRef.current?.querySelector('iframe');
        iframe?.contentWindow?.postMessage(
          { type: 'osmis-shelf:set-index', index: clamped },
          '*'
        );
        window.dispatchEvent(new CustomEvent('v5:stepchange'));
      },
    };
    return () => {
      if (window.__v5StepRegistry?.history) {
        delete window.__v5StepRegistry.history;
      }
    };
  }, [periods.length]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (typeof window !== 'undefined' && window.location.pathname === '/') return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const setupHistory = (isMobile: boolean) => {
        const cleanups: Array<() => void> = [];

        if (headingRef.current) {
          const revert = bindWordScatterReveal(headingRef.current, isMobile, undefined, {
            trigger: section,
            start: 'top 92%',
            end: isMobile ? 'top 52%' : 'top 38%',
            seedOffset: 7,
          });
          if (revert) cleanups.push(revert);
        }

        const yearEl = yearBackdropRef.current;
        const stageEl = stageRef.current;

        if (!isMobile && yearEl && stageEl) {
          // Desktop: opposing parallax watermark + smooth stage reveal (unpinned so shelf never clips)
          gsap.fromTo(
            yearEl,
            { x: -180, y: -24, rotate: -3, opacity: 0.08, force3D: true },
            {
              x: 180,
              y: 24,
              rotate: 3,
              opacity: 0.18,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: section,
                start: 'top 95%',
                end: 'bottom 15%',
                scrub: true,
                onToggle: (self) => {
                  yearEl.style.willChange = self.isActive ? 'transform, opacity' : 'auto';
                },
              },
            }
          );

          gsap.fromTo(
            stageEl,
            { y: 40, scale: 0.985, opacity: 0.78, force3D: true },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              ease: 'power3.out',
              force3D: true,
              scrollTrigger: {
                trigger: stageEl,
                start: 'top 94%',
                end: 'top 54%',
                scrub: true,
                onToggle: (self) => {
                  stageEl.style.willChange = self.isActive ? 'transform, opacity' : 'auto';
                },
              },
            }
          );
        } else {
          if (yearEl) {
            gsap.fromTo(
              yearEl,
              { x: -64, opacity: 0.08, force3D: true },
              {
                x: 64,
                opacity: 0.14,
                ease: 'none',
                force3D: true,
                scrollTrigger: {
                  trigger: section,
                  start: 'top 94%',
                  end: 'bottom 20%',
                  scrub: true,
                },
              }
            );
          }
        }

        return () => {
          cleanups.forEach((fn) => fn());
        };
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => setupHistory(false));
      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => setupHistory(true));
    }, sectionRef);

    return () => ctx.revert();
  }, [periods.length, t.historyJourney]);

  const activePeriodYear = useMemo(() => {
    const p = periods[selectedIdx] || periods[defaultIdx];
    const raw = p?.year || '2026–2027';
    return language === 'ar' ? toArabicNumerals(raw) : raw;
  }, [periods, selectedIdx, defaultIdx, language]);

  return (
    <section ref={sectionRef} id="history" className={styles.section}>
      {/* Giant opposing year watermark driven by scroll scrub */}
      <div
        ref={yearBackdropRef}
        aria-hidden="true"
        className={styles.giantYearBackdrop}
      >
        {activePeriodYear}
      </div>

      <div className={styles.outerWrap} style={{ position: 'relative', zIndex: 2 }}>
        <div className={styles.header}>
          <h2 ref={headingRef} className="display-font">{t.historyJourney}</h2>
          <p className="mono-font">{t.archiveSubtitle}</p>
        </div>
      </div>

      <div ref={stageRef} className={styles.desktopTimeline} style={{ position: 'relative', zIndex: 2 }}>
        <div className={`shader-frame ${styles.shelfFrameWrap}`}>
          <CompleteShelfLandingPage
            headingFont="iowan-old-style"
            bodyFont="inter"
            headingWeight="400"
            bodyWeight="400"
            primaryColor="#c87046"
            headingSize={60}
            bodySize={12}
            headingLetterSpacing={-0.055}
            className={styles.shelfFrame}
            style={{ background: 'transparent' }}
          />
        </div>
      </div>
    </section>
  );
}
