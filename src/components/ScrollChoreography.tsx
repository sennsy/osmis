"use client";

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const syncDesktop = () => setIsDesktopRail(!reducedMotion && mqDesktop.matches);
    syncDesktop();
    mqDesktop.addEventListener('change', syncDesktop);

    if (reducedMotion) {
      return () => mqDesktop.removeEventListener('change', syncDesktop);
    }

    const wired = new WeakSet<Element>();
    const spied = new WeakSet<Element>();
    const activeTriggers: ScrollTrigger[] = [];
    let boundSectionsCount = 0;
    const TOTAL_SECTIONS = 7; // introduction, history, organization, divisions, gallery, features, footer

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

        bindChapterSpy();

        // 0. Top hairline scroll progress bar + direct DOM-ref percentage + faint drifting numeral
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
                onUpdate: (self) => {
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

        // 1. Visi & Misi (#introduction) — opposing vertical card parallax + subtle tilt
        const introSection = document.getElementById('introduction');
        const introCards = introSection?.querySelectorAll('.ps3-card');
        if (introSection && introCards && introCards.length > 0 && !wired.has(introSection)) {
          wired.add(introSection);
          boundSectionsCount++;
          newlyBound = true;

          const introHeader = introSection.querySelector('.ps3-header');
          if (introHeader) {
            const t = gsap.fromTo(
              introHeader,
              { y: isMobile ? 22 : 52, x: isLite ? 0 : -16 },
              {
                y: isMobile ? -8 : -22,
                x: isLite ? 0 : 12,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: introSection,
                  start: 'top 95%',
                  end: 'bottom 20%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const ps3Cards = introSection.querySelectorAll('.ps3-card');
          ps3Cards.forEach((card, idx) => {
            const startY = isMobile ? (idx === 0 ? 14 : 26) : idx === 0 ? 44 : 82;
            const endY = isMobile ? (idx === 0 ? -8 : -14) : idx === 0 ? -24 : -44;
            const t = gsap.fromTo(
              card,
              { y: startY, rotate: isLite ? 0 : idx === 0 ? -0.7 : 0.9 },
              {
                y: endY,
                rotate: isLite ? 0 : idx === 0 ? 0.3 : -0.4,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: introSection,
                  start: 'top 92%',
                  end: 'bottom 15%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          });
        }

        // 2. Perjalanan OSMIS (#history) — GPU scale/lift & opposing heading drift
        const historySection = document.getElementById('history');
        if (
          historySection &&
          historySection.querySelector('[class*="desktopTimeline"]') &&
          !wired.has(historySection)
        ) {
          wired.add(historySection);
          boundSectionsCount++;
          newlyBound = true;

          const historyHeader = historySection.querySelector('[class*="header"]');
          const h2 = historyHeader?.querySelector('h2');
          const p = historyHeader?.querySelector('p');

          if (h2) {
            const t = gsap.fromTo(
              h2,
              { x: isLite ? 0 : -34, y: isMobile ? 16 : 34 },
              {
                x: 0,
                y: 0,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: historySection,
                  start: 'top 95%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          if (p) {
            const t = gsap.fromTo(
              p,
              { x: isLite ? 0 : 34, y: isMobile ? 12 : 24 },
              {
                x: 0,
                y: 0,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: historySection,
                  start: 'top 95%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const timelineStage = historySection.querySelector('[class*="desktopTimeline"]');
          if (timelineStage) {
            const t = gsap.fromTo(
              timelineStage,
              { y: isMobile ? 28 : 64, scale: isMobile ? 0.96 : 0.92, opacity: 0.72 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: timelineStage,
                  start: 'top 96%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 3. Struktur Organisasi 2026–2027 (#organization) — rule draw + split-drift heading + showcase zoom
        const orgSection = document.getElementById('organization');
        if (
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
          const orgH2 = orgHeader?.querySelector('h2');
          const orgH3 = orgHeader?.querySelector('h3');

          if (orgH2) {
            const t = gsap.fromTo(
              orgH2,
              { x: isLite ? 0 : -42, y: isMobile ? 16 : 36 },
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

        // 4. Divisi (#divisions) — GPU lens zoom-in and exit recede
        const divSection = document.getElementById('divisions');
        if (divSection && !wired.has(divSection)) {
          wired.add(divSection);
          boundSectionsCount++;
          newlyBound = true;

          const divStage = divSection.firstElementChild;
          if (divStage) {
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: divSection,
                start: 'top 96%',
                end: 'bottom 8%',
                scrub: true,
              },
            });
            tl.fromTo(
              divStage,
              { scale: isMobile ? 0.96 : 0.92, y: isMobile ? 20 : 48 },
              { scale: 1, y: 0, duration: 0.4, force3D: true, ease: 'none' }
            )
              .to(divStage, { scale: 1, y: 0, duration: 0.3, force3D: true, ease: 'none' })
              .to(divStage, { scale: isMobile ? 0.975 : 0.95, y: isMobile ? -12 : -28, duration: 0.3, force3D: true, ease: 'none' });
            if (tl.scrollTrigger) activeTriggers.push(tl.scrollTrigger);
          }
        }

        // 5. Galeri (#gallery) — multi-column opposing parallax wave with whisper of fan tilt
        const gallerySection = document.getElementById('gallery');
        if (
          gallerySection &&
          gallerySection.querySelectorAll('[class*="folderCell"]').length > 0 &&
          !wired.has(gallerySection)
        ) {
          wired.add(gallerySection);
          boundSectionsCount++;
          newlyBound = true;

          const galHeader = gallerySection.querySelector('[class*="header"]');
          const galH2 = galHeader?.querySelector('h2');
          if (galH2) {
            const t = gsap.fromTo(
              galH2,
              { x: isLite ? 0 : -28, y: isMobile ? 16 : 36 },
              {
                x: 0,
                y: 0,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: gallerySection,
                  start: 'top 95%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const folderCells = gallerySection.querySelectorAll('[class*="folderCell"]');
          folderCells.forEach((cell, idx) => {
            const desktopStart = [64, 104, 46][idx % 3];
            const desktopEnd = [-14, -26, -8][idx % 3];
            const desktopTilt = [-1.4, 0, 1.4][idx % 3];
            const mobileStart = [24, 38][idx % 2];
            const mobileEnd = [-6, -10][idx % 2];
            const t = gsap.fromTo(
              cell,
              {
                y: isMobile ? mobileStart : desktopStart,
                scale: isMobile ? 0.96 : 0.93,
                rotate: isLite ? 0 : desktopTilt,
              },
              {
                y: isMobile ? mobileEnd : desktopEnd,
                scale: 1,
                rotate: 0,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: cell,
                  start: 'top 98%',
                  end: 'bottom 18%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          });

          const loadMore = gallerySection.querySelector('[class*="loadMoreContainer"]');
          if (loadMore) {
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
        }

        // 6. Fitur (#features) — split-drift header + GPU grid scale settle
        const featuresSection = document.getElementById('features');
        if (
          featuresSection &&
          featuresSection.querySelector('[class*="featuresGridWrapper"]')?.firstElementChild &&
          !wired.has(featuresSection)
        ) {
          wired.add(featuresSection);
          boundSectionsCount++;
          newlyBound = true;

          const featHeader = featuresSection.querySelector('[class*="featuresHeader"]');
          const featH2 = featHeader?.querySelector('h2');
          const featP = featHeader?.querySelector('p');

          if (featH2) {
            const t = gsap.fromTo(
              featH2,
              { x: isLite ? 0 : -34, y: isMobile ? 16 : 34 },
              {
                x: 0,
                y: 0,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: featuresSection,
                  start: 'top 95%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          if (featP) {
            const t = gsap.fromTo(
              featP,
              { x: isLite ? 0 : 34, y: isMobile ? 12 : 22 },
              {
                x: 0,
                y: 0,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: featuresSection,
                  start: 'top 95%',
                  end: 'top 38%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const featGrid = featuresSection.querySelector('[class*="featuresGridWrapper"]');
          if (featGrid) {
            const t = gsap.fromTo(
              featGrid,
              { y: isMobile ? 24 : 54, scale: isMobile ? 0.965 : 0.93, opacity: 0.72 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                force3D: true,
                ease: 'none',
                scrollTrigger: {
                  trigger: featGrid,
                  start: 'top 96%',
                  end: 'top 44%',
                  scrub: true,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 7. Footer — GPU upward uncover
        const footerEl = document.querySelector('.osmis-doodle-footer');
        if (footerEl && !wired.has(footerEl)) {
          wired.add(footerEl);
          boundSectionsCount++;
          newlyBound = true;

          const t = gsap.fromTo(
            footerEl,
            { y: isMobile ? 22 : 54, scale: isMobile ? 0.985 : 0.955 },
            {
              y: 0,
              scale: 1,
              force3D: true,
              ease: 'none',
              scrollTrigger: {
                trigger: footerEl,
                start: 'top 98%',
                end: 'top 52%',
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

        const observer = new MutationObserver(() => {
          const added = bindAllSections(isMobile);
          if (added) scheduleRefresh();
          if (boundSectionsCount >= TOTAL_SECTIONS) {
            observer.disconnect();
          }
        });

        if (boundSectionsCount < TOTAL_SECTIONS) {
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
      mqDesktop.removeEventListener('change', syncDesktop);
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
