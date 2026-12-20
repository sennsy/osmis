"use client";

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Adds smooth, continuous scrubbed scroll choreography (ala noth.in)
 * across all home-page sections using only transform/clip-path/opacity.
 * Preserves all existing layout, classes, typography, and content.
 * Handles dynamically imported sections via MutationObserver + WeakSet.
 */
export default function ScrollChoreography() {
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const wired = new WeakSet<Element>();
    const activeTriggers: ScrollTrigger[] = [];
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const bindAllSections = (isMobile: boolean) => {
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

        // 1. Visi & Misi (#introduction)
        const introSection = document.getElementById('introduction');
        if (introSection) {
          const introHeader = introSection.querySelector('.ps3-header');
          if (introHeader && !wired.has(introHeader)) {
            wired.add(introHeader);
            const t = gsap.fromTo(
              introHeader,
              { y: isMobile ? 16 : 34 },
              {
                y: isMobile ? -8 : -16,
                ease: 'none',
                scrollTrigger: {
                  trigger: introSection,
                  start: 'top 92%',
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
            // Opposing subtle depth between Visi & Misi cards (y only so CSS scale(1.03) stays intact)
            const startY = isMobile ? (idx === 0 ? 12 : 20) : idx === 0 ? 28 : 48;
            const endY = isMobile ? (idx === 0 ? -6 : -10) : idx === 0 ? -16 : -30;
            const t = gsap.fromTo(
              card,
              { y: startY },
              {
                y: endY,
                ease: 'none',
                scrollTrigger: {
                  trigger: introSection,
                  start: 'top 90%',
                  end: 'bottom 15%',
                  scrub: 0.7,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          });
        }

        // 2. Perjalanan OSMIS (#history)
        const historySection = document.getElementById('history');
        if (historySection) {
          const historyHeader = historySection.querySelector('[class*="header"]');
          if (historyHeader && !wired.has(historyHeader)) {
            wired.add(historyHeader);
            const t = gsap.fromTo(
              historyHeader,
              { y: isMobile ? 18 : 38 },
              {
                y: isMobile ? -6 : -14,
                ease: 'none',
                scrollTrigger: {
                  trigger: historySection,
                  start: 'top 94%',
                  end: 'top 25%',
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
              { y: isMobile ? 22 : 52, scale: isMobile ? 0.985 : 0.96 },
              {
                y: 0,
                scale: 1,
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

        // 3. Struktur Organisasi 2026–2027 (#organization)
        const orgSection = document.getElementById('organization');
        if (orgSection) {
          const orgLine = orgSection.querySelector('[class*="headerTop"] > [class*="line"]');
          if (orgLine && !wired.has(orgLine)) {
            wired.add(orgLine);
            const t = gsap.fromTo(
              orgLine,
              { scaleX: 0.12 },
              {
                scaleX: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: orgSection,
                  start: 'top 92%',
                  end: 'top 48%',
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
              { y: isMobile ? 18 : 40 },
              {
                y: isMobile ? -6 : -16,
                ease: 'none',
                scrollTrigger: {
                  trigger: orgSection,
                  start: 'top 94%',
                  end: 'top 25%',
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
                y: isMobile ? 20 : 42,
                scale: isMobile ? 0.985 : 0.965,
                clipPath: isMobile ? 'inset(2% 0% 0% 0%)' : 'inset(5% 0% 0% 0%)',
              },
              {
                y: 0,
                scale: 1,
                clipPath: 'inset(0% 0% 0% 0%)',
                ease: 'none',
                scrollTrigger: {
                  trigger: orgShowcase,
                  start: 'top 95%',
                  end: 'top 38%',
                  scrub: 0.75,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 4. Divisi (#divisions)
        const divSection = document.getElementById('divisions');
        if (divSection) {
          const divStage = divSection.firstElementChild;
          if (divStage && !wired.has(divStage)) {
            wired.add(divStage);
            const t = gsap.fromTo(
              divStage,
              { y: isMobile ? 18 : 40, scale: isMobile ? 0.985 : 0.955 },
              {
                y: 0,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: divSection,
                  start: 'top 96%',
                  end: 'top 28%',
                  scrub: 0.8,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 5. Galeri (#gallery)
        const gallerySection = document.getElementById('gallery');
        if (gallerySection) {
          const galHeader = gallerySection.querySelector('[class*="header"]');
          if (galHeader && !wired.has(galHeader)) {
            wired.add(galHeader);
            const t = gsap.fromTo(
              galHeader,
              { y: isMobile ? 16 : 36 },
              {
                y: isMobile ? -6 : -14,
                ease: 'none',
                scrollTrigger: {
                  trigger: gallerySection,
                  start: 'top 94%',
                  end: 'top 28%',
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
            const colOffset = isMobile ? (idx % 2) * 14 : (idx % 3) * 20;
            const t = gsap.fromTo(
              cell,
              { y: (isMobile ? 22 : 42) + colOffset, scale: isMobile ? 0.985 : 0.96 },
              {
                y: 0,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: cell,
                  start: 'top 96%',
                  end: 'top 56%',
                  scrub: 0.7,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          });
        }

        // 6. Fitur (#features)
        const featuresSection = document.getElementById('features');
        if (featuresSection) {
          const featHeader = featuresSection.querySelector('[class*="featuresHeader"]');
          if (featHeader && !wired.has(featHeader)) {
            wired.add(featHeader);
            const t = gsap.fromTo(
              featHeader,
              { y: isMobile ? 16 : 34 },
              {
                y: isMobile ? -6 : -14,
                ease: 'none',
                scrollTrigger: {
                  trigger: featuresSection,
                  start: 'top 94%',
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
              { y: isMobile ? 20 : 44, scale: isMobile ? 0.985 : 0.965 },
              {
                y: 0,
                scale: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: featGrid,
                  start: 'top 96%',
                  end: 'top 46%',
                  scrub: 0.75,
                },
              }
            );
            if (t.scrollTrigger) activeTriggers.push(t.scrollTrigger);
          }
        }

        // 7. Footer smooth reveal lift
        const footerEl = document.querySelector('.osmis-doodle-footer');
        if (footerEl && !wired.has(footerEl)) {
          wired.add(footerEl);
          const t = gsap.fromTo(
            footerEl,
            { y: isMobile ? 18 : 36, scale: isMobile ? 0.99 : 0.975 },
            {
              y: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: footerEl,
                start: 'top 98%',
                end: 'top 52%',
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

        // Initial staggered refresh as dynamic chunks & fonts settle
        const t1 = setTimeout(() => ScrollTrigger.refresh(), 300);
        const t2 = setTimeout(() => ScrollTrigger.refresh(), 1000);

        return () => {
          observer.disconnect();
          clearTimeout(t1);
          clearTimeout(t2);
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
      if (refreshTimer) clearTimeout(refreshTimer);
      activeTriggers.forEach((st) => st.kill());
      ctx.revert();
    };
  }, []);

  return (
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
  );
}
