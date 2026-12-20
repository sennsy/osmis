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
 * Orchestrates noth.in-style continuous scroll transitions across all home sections:
 * - Top hairline progress indicator
 * - Desktop floating chapter index rail (00 -> 06) with live scroll tracking
 * - Strong yet smooth scrubbed parallax, scale, clip-path shutters, and opposing card depth
 * Strictly transform / clip-path / opacity only. Never hides hero on load.
 */
export default function ScrollChoreography() {
  const progressBarRef = useRef<HTMLDivElement>(null);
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
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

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

      const bindAllSections = (isMobile: boolean) => {
        bindChapterSpy();

        // 0. Top hairline scroll progress indicator
        if (progressBarRef.current && !wired.has(progressBarRef.current)) {
          wired.add(progressBarRef.current);
          const tween = gsap.fromTo(
            progressBarRef.current,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: document.documentElement,
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0.2,
              },
            }
          );
          if (tween.scrollTrigger) activeTriggers.push(tween.scrollTrigger);
        }

        // 1. Visi & Misi (#introduction) — opposing card parallax & heading drift
        const introSection = document.getElementById('introduction');
        if (introSection) {
          const introHeader = introSection.querySelector('.ps3-header');
          if (introHeader && !wired.has(introHeader)) {
            wired.add(introHeader);
            const t = gsap.fromTo(
              introHeader,
              { y: isMobile ? 22 : 54 },
              {
                y: isMobile ? -8 : -24,
                ease: 'none',
                scrollTrigger: {
                  trigger: introSection,
                  start: 'top 95%',
                  end: 'bottom 20%',
                  scrub: 0.65,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const ps3Cards = introSection.querySelectorAll('.ps3-card');
          ps3Cards.forEach((card, idx) => {
            if (wired.has(card)) return;
            wired.add(card);
            // Distinct opposing vertical velocity between Visi & Misi cards (y only so CSS scale stays intact)
            const startY = isMobile ? (idx === 0 ? 16 : 28) : idx === 0 ? 44 : 84;
            const endY = isMobile ? (idx === 0 ? -8 : -14) : idx === 0 ? -24 : -46;
            const t = gsap.fromTo(
              card,
              { y: startY },
              {
                y: endY,
                ease: 'none',
                scrollTrigger: {
                  trigger: introSection,
                  start: 'top 92%',
                  end: 'bottom 15%',
                  scrub: 0.7,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          });
        }

        // 2. Perjalanan OSMIS (#history) — shutter clip-path & scale settle
        const historySection = document.getElementById('history');
        if (historySection) {
          const historyHeader = historySection.querySelector('[class*="header"]');
          if (historyHeader && !wired.has(historyHeader)) {
            wired.add(historyHeader);
            const t = gsap.fromTo(
              historyHeader,
              { y: isMobile ? 24 : 58, scale: isMobile ? 0.97 : 0.94 },
              {
                y: isMobile ? -8 : -20,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: historySection,
                  start: 'top 95%',
                  end: 'top 28%',
                  scrub: 0.65,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const timelineStage = historySection.querySelector('[class*="desktopTimeline"]');
          if (timelineStage && !wired.has(timelineStage)) {
            wired.add(timelineStage);
            const t = gsap.fromTo(
              timelineStage,
              {
                y: isMobile ? 28 : 68,
                scale: isMobile ? 0.97 : 0.915,
                clipPath: isMobile ? 'inset(3% 0% 0% 0%)' : 'inset(8% 3% 0% 3%)',
              },
              {
                y: 0,
                scale: 1,
                clipPath: 'inset(0% 0% 0% 0%)',
                ease: 'none',
                scrollTrigger: {
                  trigger: timelineStage,
                  start: 'top 96%',
                  end: 'top 38%',
                  scrub: 0.75,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 3. Struktur Organisasi 2026–2027 (#organization) — rule draw + dramatic wipe
        const orgSection = document.getElementById('organization');
        if (orgSection) {
          const orgLine = orgSection.querySelector('[class*="headerTop"] > [class*="line"]');
          if (orgLine && !wired.has(orgLine)) {
            wired.add(orgLine);
            const t = gsap.fromTo(
              orgLine,
              { scaleX: 0.08 },
              {
                scaleX: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: orgSection,
                  start: 'top 94%',
                  end: 'top 46%',
                  scrub: 0.6,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const orgHeader = orgSection.querySelector('[class*="container"] > [class*="header"]');
          if (orgHeader && !wired.has(orgHeader)) {
            wired.add(orgHeader);
            const t = gsap.fromTo(
              orgHeader,
              { y: isMobile ? 24 : 58, scale: isMobile ? 0.97 : 0.93 },
              {
                y: isMobile ? -8 : -20,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: orgSection,
                  start: 'top 95%',
                  end: 'top 28%',
                  scrub: 0.65,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const orgContainer = orgSection.querySelector('[class*="container"]');
          const orgShowcase = orgContainer?.lastElementChild;
          if (orgShowcase && orgShowcase !== orgHeader && !wired.has(orgShowcase)) {
            wired.add(orgShowcase);
            const t = gsap.fromTo(
              orgShowcase,
              {
                y: isMobile ? 26 : 62,
                scale: isMobile ? 0.97 : 0.92,
                clipPath: isMobile ? 'inset(4% 0% 0% 0%)' : 'inset(10% 2% 0% 2%)',
              },
              {
                y: 0,
                scale: 1,
                clipPath: 'inset(0% 0% 0% 0%)',
                ease: 'none',
                scrollTrigger: {
                  trigger: orgShowcase,
                  start: 'top 96%',
                  end: 'top 38%',
                  scrub: 0.75,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 4. Divisi (#divisions) — cinematic lens scale-in and gentle exit recede
        const divSection = document.getElementById('divisions');
        if (divSection) {
          const divStage = divSection.firstElementChild;
          if (divStage && !wired.has(divStage)) {
            wired.add(divStage);
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: divSection,
                start: 'top 96%',
                end: 'bottom 8%',
                scrub: 0.75,
              },
            });
            tl.fromTo(
              divStage,
              {
                scale: isMobile ? 0.96 : 0.9,
                y: isMobile ? 20 : 48,
                clipPath: isMobile ? 'inset(2% 0% 2% 0%)' : 'inset(6% 3% 6% 3%)',
              },
              {
                scale: 1,
                y: 0,
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.42,
                ease: 'none',
              }
            )
              .to(divStage, {
                scale: 1,
                y: 0,
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.3,
                ease: 'none',
              })
              .to(divStage, {
                scale: isMobile ? 0.98 : 0.945,
                y: isMobile ? -12 : -32,
                duration: 0.28,
                ease: 'none',
              });
            if (tl.scrollTrigger) activeTriggers.push(tl.scrollTrigger);
          }
        }

        // 5. Galeri (#gallery) — multi-column opposing parallax wave (no clip-path so folder flaps pop cleanly)
        const gallerySection = document.getElementById('gallery');
        if (gallerySection) {
          const galHeader = gallerySection.querySelector('[class*="header"]');
          if (galHeader && !wired.has(galHeader)) {
            wired.add(galHeader);
            const t = gsap.fromTo(
              galHeader,
              { y: isMobile ? 20 : 50, scale: isMobile ? 0.97 : 0.95 },
              {
                y: isMobile ? -8 : -20,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: gallerySection,
                  start: 'top 95%',
                  end: 'top 30%',
                  scrub: 0.65,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const folderCells = gallerySection.querySelectorAll('[class*="folderCell"]');
          folderCells.forEach((cell, idx) => {
            if (wired.has(cell)) return;
            wired.add(cell);
            // Multi-column opposing speed wave like an editorial contact sheet
            const desktopStart = [66, 108, 48][idx % 3];
            const desktopEnd = [-14, -30, -8][idx % 3];
            const mobileStart = [28, 44][idx % 2];
            const mobileEnd = [-6, -12][idx % 2];
            const t = gsap.fromTo(
              cell,
              {
                y: isMobile ? mobileStart : desktopStart,
                scale: isMobile ? 0.97 : 0.925,
              },
              {
                y: isMobile ? mobileEnd : desktopEnd,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: cell,
                  start: 'top 98%',
                  end: 'bottom 18%',
                  scrub: 0.72,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          });

          const loadMore = gallerySection.querySelector('[class*="loadMoreContainer"]');
          if (loadMore && !wired.has(loadMore)) {
            wired.add(loadMore);
            const t = gsap.fromTo(
              loadMore,
              { y: isMobile ? 16 : 36, scale: 0.95 },
              {
                y: 0,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: loadMore,
                  start: 'top 96%',
                  end: 'top 62%',
                  scrub: 0.65,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 6. Fitur (#features) — shutter scale settle
        const featuresSection = document.getElementById('features');
        if (featuresSection) {
          const featHeader = featuresSection.querySelector('[class*="featuresHeader"]');
          if (featHeader && !wired.has(featHeader)) {
            wired.add(featHeader);
            const t = gsap.fromTo(
              featHeader,
              { y: isMobile ? 20 : 48, scale: isMobile ? 0.97 : 0.945 },
              {
                y: isMobile ? -8 : -18,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: featuresSection,
                  start: 'top 95%',
                  end: 'top 30%',
                  scrub: 0.65,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }

          const featGrid = featuresSection.querySelector('[class*="featuresGridWrapper"]');
          if (featGrid && !wired.has(featGrid)) {
            wired.add(featGrid);
            const t = gsap.fromTo(
              featGrid,
              {
                y: isMobile ? 24 : 58,
                scale: isMobile ? 0.97 : 0.93,
                clipPath: isMobile ? 'inset(3% 0% 0% 0%)' : 'inset(8% 0% 0% 0%)',
              },
              {
                y: 0,
                scale: 1,
                clipPath: 'inset(0% 0% 0% 0%)',
                ease: 'none',
                scrollTrigger: {
                  trigger: featGrid,
                  start: 'top 96%',
                  end: 'top 44%',
                  scrub: 0.75,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 7. Footer — dramatic curtain uncover
        const footerEl = document.querySelector('.osmis-doodle-footer');
        if (footerEl && !wired.has(footerEl)) {
          wired.add(footerEl);
          const t = gsap.fromTo(
            footerEl,
            {
              y: isMobile ? 24 : 60,
              scale: isMobile ? 0.985 : 0.95,
              clipPath: isMobile ? 'inset(3% 0% 0% 0%)' : 'inset(8% 0% 0% 0%)',
            },
            {
              y: 0,
              scale: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              ease: 'none',
              scrollTrigger: {
                trigger: footerEl,
                start: 'top 98%',
                end: 'top 48%',
                scrub: 0.7,
              },
            }
          );
          if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
        }
      };

      const runWithCurrentViewport = (isMobile: boolean) => {
        bindAllSections(isMobile);

        const observer = new MutationObserver(() => {
          bindAllSections(isMobile);
          if (refreshTimer) clearTimeout(refreshTimer);
          refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 160);
        });

        const observeTarget = document.querySelector('main') || document.body;
        observer.observe(observeTarget, { childList: true, subtree: true });

        const t1 = setTimeout(() => ScrollTrigger.refresh(), 300);
        const t2 = setTimeout(() => ScrollTrigger.refresh(), 1000);
        const t3 = setTimeout(() => ScrollTrigger.refresh(), 1800);

        return () => {
          observer.disconnect();
          clearTimeout(t1);
          clearTimeout(t2);
          clearTimeout(t3);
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
      if (refreshTimer) clearTimeout(refreshTimer);
      activeTriggers.forEach((st) => st.kill());
      ctx.revert();
    };
  }, []);

  const handleJump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__lenis) {
      window.__lenis.scrollTo(el, { duration: 1.2 });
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

      {/* Minimal desktop-only chapter index rail (ala noth.in editorial index) */}
      {isDesktopRail && (
        <aside
          aria-label="Indeks bagian halaman"
          style={{
            position: 'fixed',
            right: '1.15rem',
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 40,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '0.55rem',
            pointerEvents: 'none',
          }}
        >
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
                      transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, background-color 0.25s ease',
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
