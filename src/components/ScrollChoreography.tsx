"use client";

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { bindDataSpeedElements } from '../lib/scrollMotion';

gsap.registerPlugin(ScrollTrigger);

interface Chapter {
  id: string;
  num: string;
  label: string;
}

const CHAPTERS: Chapter[] = [
  { id: 'hero', num: '00', label: 'OSMIS' },
  { id: 'introduction', num: '01', label: 'VISI & MISI' },
  { id: 'history', num: '02', label: 'PERJALANAN' },
  { id: 'organization', num: '03', label: 'PENGURUS' },
  { id: 'divisions', num: '04', label: 'DIVISI' },
  { id: 'gallery', num: '05', label: 'GALERI' },
  { id: 'features', num: '06', label: 'FITUR' },
];

/**
 * 60fps GPU-only scroll choreography inspired by noth.in:
 * - ZERO clip-path animations during scrub (eliminates CPU repaint lag on low-end devices)
 * - scrub: true synced 1:1 with Lenis (eliminates double-smoothing rubbery stutter)
 * - Single faint drifting giant chapter numeral (01 -> 06) for editorial depth
 * - Desktop floating chapter rail with live DOM-ref percentage (zero per-pixel React re-renders)
 * - Smart MutationObserver that disconnects automatically once all sections are bound
 */
export default function ScrollChoreography() {
  const progressBarRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const watermarkNumRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isDesktopRail, setIsDesktopRail] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isMobileV5 =
      window.location.pathname === '/' &&
      window.matchMedia('(pointer: coarse), (max-width: 767px)').matches;
    if (isMobileV5) {
      setIsDesktopRail(false);
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const syncDesktop = () => setIsDesktopRail(!reducedMotion && mqDesktop.matches);
    syncDesktop();
    if (typeof mqDesktop.addEventListener === 'function') {
      mqDesktop.addEventListener('change', syncDesktop);
    }

    if (reducedMotion) {
      return () => {
        if (typeof mqDesktop.removeEventListener === 'function') {
          mqDesktop.removeEventListener('change', syncDesktop);
        }
      };
    }

    const wired = new WeakSet<Element>();
    const spied = new WeakSet<Element>();
    const activeTriggers: ScrollTrigger[] = [];
    let boundSectionsCount = 0;
    const TOTAL_SECTIONS = 2; // organization (line/h3/showcase) & gallery (loadMore)

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const bindChapterSpy = () => {
        CHAPTERS.forEach((ch, idx) => {
          const el = document.getElementById(ch.id);
          if (!el || spied.has(el)) return;
          spied.add(el);

          const st = ScrollTrigger.create({
            trigger: el,
            start: 'top 52%',
            end: 'bottom 52%',
            onEnter: () => setActiveIdx(idx),
            onEnterBack: () => setActiveIdx(idx),
          });
          activeTriggers.push(st);
        });
      };

      const bindAllSections = (isMobile: boolean): boolean => {
        const isLite = Boolean(window.__osmisLowEnd) || isMobile;
        let newlyBound = false;

        if (bindDataSpeedElements(document, isMobile, wired, activeTriggers) > 0) {
          newlyBound = true;
        }

        const isV5Home = window.location.pathname === '/';

        if (!isV5Home) {
          bindChapterSpy();
        }

        // 0. Top hairline scroll progress bar (hidden elements skipped on '/' where v5-snap hides them)
        if (progressBarRef.current && !wired.has(progressBarRef.current)) {
          wired.add(progressBarRef.current);
          const tween = gsap.fromTo(
            progressBarRef.current,
            { scaleX: 0 },
            {
              scaleX: 1,
              force3D: true,
              ease: 'none',
              scrollTrigger: {
                trigger: document.documentElement,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
                onUpdate: isV5Home
                  ? undefined
                  : (self) => {
                      if (percentRef.current) {
                        const pct = Math.round(self.progress * 100);
                        percentRef.current.textContent = `${String(pct).padStart(2, '0')}%`;
                      }
                      if (watermarkNumRef.current) {
                        const drift = (self.progress - 0.5) * (isMobile ? -40 : -90);
                        watermarkNumRef.current.style.transform = `translate3d(-50%, calc(-50% + ${drift.toFixed(1)}px), 0)`;
                      }
                    },
              },
            }
          );
          if (tween.scrollTrigger) activeTriggers.push(tween.scrollTrigger);
        }

        // 1. Struktur Organisasi 2026–2027 (#organization) — rule draw + subtitle drift + showcase settle
        // (h2 word-scatter reveal is owned by OrganizationChart.tsx; on '/' owned by V5Stage3Motion)
        const orgSection = document.getElementById('organization');
        if (
          !isV5Home &&
          orgSection &&
          orgSection.querySelector('[class*="container"] > [class*="header"]') &&
          !wired.has(orgSection)
        ) {
          wired.add(orgSection);
          boundSectionsCount++;
          newlyBound = true;

          const orgLine = orgSection.querySelector('[class*="headerTop"] > [class*="line"]');
          if (orgLine) {
            const t = gsap.fromTo(
              orgLine,
              { scaleX: 0.08 },
              {
                scaleX: 1,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: orgSection,
                  start: 'top 94%',
                  end: 'top 46%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const orgHeader = orgSection.querySelector('[class*="container"] > [class*="header"]');
          const orgH3 = orgHeader?.querySelector('h3');

          if (orgH3) {
            const t = gsap.fromTo(
              orgH3,
              { x: isLite ? 0 : 42, y: isMobile ? 12 : 24 },
              {
                x: 0,
                y: 0,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: orgSection,
                  start: 'top 95%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const orgContainer = orgSection.querySelector('[class*="container"]');
          const orgShowcase = orgContainer?.lastElementChild;
          if (orgShowcase && orgShowcase !== orgHeader) {
            const t = gsap.fromTo(
              orgShowcase,
              { y: isMobile ? 26 : 58, scale: isMobile ? 0.965 : 0.93, opacity: 0.72 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: orgShowcase,
                  start: 'top 96%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 2. Galeri (#gallery) — loadMore button subtle settle only
        // (h2 word-scatter and per-column folder flights are owned by Gallery.tsx)
        const gallerySection = document.getElementById('gallery');
        const loadMore = gallerySection?.querySelector('[class*="loadMoreContainer"]');
        if (!isV5Home && gallerySection && loadMore && !wired.has(gallerySection)) {
          wired.add(gallerySection);
          boundSectionsCount++;
          newlyBound = true;

          const t = gsap.fromTo(
            loadMore,
            { y: isMobile ? 16 : 36, scale: 0.95 },
            {
              y: 0,
              scale: 1,
              force3D: true,
              ease: 'none',
              scrollTrigger: {
                trigger: loadMore,
                start: 'top 96%',
                end: 'top 62%',
                scrub: true,
              },
            }
          );
          if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
        }

        return newlyBound;
      };

      const runWithCurrentViewport = (isMobile: boolean) => {
        bindAllSections(isMobile);

        let refreshTimer: ReturnType<typeof setTimeout> | undefined;
        const scheduleRefresh = () => {
          if (refreshTimer) clearTimeout(refreshTimer);
          refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 180);
        };

        const isV5Home = window.location.pathname === '/';
        const observer = new MutationObserver(() => {
          const added = bindAllSections(isMobile);
          if (added) scheduleRefresh();
          if (boundSectionsCount >= TOTAL_SECTIONS) {
            observer.disconnect();
          }
        });

        if (!isV5Home && boundSectionsCount < TOTAL_SECTIONS) {
          const observeTarget = document.querySelector('main') || document.body;
          observer.observe(observeTarget, { childList: true, subtree: true });
        }

        const t1 = setTimeout(() => ScrollTrigger.refresh(), 450);

        return () => {
          observer.disconnect();
          clearTimeout(t1);
          if (refreshTimer) clearTimeout(refreshTimer);
        };
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        return runWithCurrentViewport(false);
      });

      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
        return runWithCurrentViewport(true);
      });
    });

    return () => {
      if (typeof mqDesktop.removeEventListener === 'function') {
        mqDesktop.removeEventListener('change', syncDesktop);
      }
      activeTriggers.forEach((st) => st.kill());
      ctx.revert();
    };
  }, []);

  const handleJump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__lenis) {
      window.__lenis.scrollTo(el, { duration: 1.1 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeChapter = CHAPTERS[activeIdx] || CHAPTERS[0];

  return (
    <>
      {/* Top hairline scroll progress indicator */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '2px',
          background: 'linear-gradient(90deg, var(--osmis-green), var(--osmis-yellow))',
          transformOrigin: 'left center',
          transform: 'scaleX(0)',
          zIndex: 9998,
          pointerEvents: 'none',
          willChange: 'transform',
        }}
      />

      {/* Single ultra-lightweight GPU drifting editorial chapter numeral behind page */}
      <div
        ref={watermarkNumRef}
        aria-hidden="true"
        className="display-font"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate3d(-50%, -50%, 0)',
          fontSize: 'clamp(9rem, 26vw, 24rem)',
          fontWeight: 700,
          fontStyle: 'italic',
          lineHeight: 1,
          letterSpacing: '-0.04em',
          color: 'var(--osmis-green)',
          opacity: activeIdx === 0 ? 0 : 0.036,
          transition: 'opacity 0.45s ease',
          pointerEvents: 'none',
          userSelect: 'none',
          zIndex: 0,
          willChange: 'transform, opacity',
        }}
      >
        {activeChapter.num}
      </div>

      {/* Minimal desktop-only chapter index rail with live 00%–100% readout */}
      {isDesktopRail && (
        <aside
          aria-label="Indeks bagian halaman"
          style={{
            position: 'fixed',
            right: '1.15rem',
            top: '50%',
            transform: 'translate3d(0, -50%, 0)',
            zIndex: 40,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '0.55rem',
            pointerEvents: 'none',
          }}
        >
          <span
            ref={percentRef}
            className="mono-font"
            style={{
              fontSize: '0.62rem',
              letterSpacing: '0.12em',
              color: 'var(--osmis-yellow)',
              opacity: 0.85,
              fontVariantNumeric: 'tabular-nums',
              marginBottom: '0.15rem',
            }}
          >
            00%
          </span>

          <div
            className="mono-font"
            style={{
              fontSize: '0.62rem',
              letterSpacing: '0.16em',
              color: 'var(--osmis-green)',
              opacity: 0.78,
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
              marginBottom: '0.35rem',
              whiteSpace: 'nowrap',
            }}
          >
            {activeChapter.num} — {activeChapter.label}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '0.45rem',
              pointerEvents: 'auto',
            }}
          >
            {CHAPTERS.map((ch, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  title={`${ch.num} ${ch.label}`}
                  aria-label={`${ch.num} ${ch.label}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => handleJump(ch.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '3px 0',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      width: '18px',
                      height: isActive ? '2px' : '1px',
                      backgroundColor: isActive ? 'var(--osmis-green)' : 'var(--text-color)',
                      opacity: isActive ? 0.95 : 0.25,
                      transformOrigin: 'right center',
                      transform: isActive ? 'scaleX(1)' : 'scaleX(0.5)',
                      transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, background-color 0.25s ease',
                    }}
                  />
                </button>
              );
            })}
          </div>
        </aside>
      )}
    </>
  );
}
