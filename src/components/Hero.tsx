"use client";

import React, { useState, useRef, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from './LanguageProvider';
import { useTheme } from 'next-themes';
import { toArabicNumerals } from '../utils/arabicNumerals';
import { HalftoneWordmarkFooter } from './ui/halftone-wordmark-footer';
import { useLenis } from './SmoothScrollProvider';
import styles from './Hero.module.css';

gsap.registerPlugin(ScrollTrigger);

interface DivisionItem {
  id: string;
  nameKey?: string;
  name: string;
  icon?: string;
}

const HERO_DIVISIONS: DivisionItem[] = [
  { id: 'keamanan', nameKey: 'divKeamanan', name: 'Keamanan', icon: '/amn.png?v=2' },
  { id: 'ibadah', nameKey: 'divIbadah', name: 'Ibadah', icon: '/ibadah.png?v=2' },
  { id: 'kebersihan_olahraga', nameKey: 'divKebersihan', name: 'Kebersihan dan Olahraga', icon: '/kebersihan-olahraga.png?v=2' },
  { id: 'kesehatan_dapur', nameKey: 'divKesehatan', name: 'Kesehatan dan Dapur', icon: '/kesehatan-dapur.png?v=2' },
  { id: 'bahasa', nameKey: 'divBahasa', name: 'Bahasa', icon: '/bahasa.png?v=2' },
  { id: 'sarpras', nameKey: 'divSarpras', name: 'Sarana dan Prasarana', icon: '/sarpras.png?v=2' },
];

export default function Hero() {
  const { t, language } = useLanguage();
  const { resolvedTheme } = useTheme();
  const { lenis } = useLenis();
  const [mounted, setMounted] = useState(false);
  const [videoDone, setVideoDone] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const watermarkRef = useRef<HTMLImageElement>(null);
  const archWrapperRef = useRef<HTMLDivElement>(null);
  const titleRevealRef = useRef<HTMLDivElement>(null);
  const scrollBtnRef = useRef<HTMLButtonElement>(null);
  const mouseFarRef = useRef<HTMLDivElement>(null);
  const mouseNearRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setVideoDone(true);
      return;
    }
    const vid = videoRef.current;
    if (vid) {
      const p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => setVideoDone(true));
      }
    }
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;
    if (typeof window !== 'undefined' && window.location.pathname === '/') return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const setupHeroMotion = (isMobile: boolean) => {
        const isLite = Boolean(window.__osmisLowEnd) || isMobile;

        // ─── 1. WATERMARK DEEP PARALLAX (FAR LAYER) ───
        if (watermarkRef.current) {
          gsap.set(watermarkRef.current, {
            xPercent: -50,
            yPercent: -50,
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            force3D: true,
          });
          gsap.to(watermarkRef.current, {
            y: isMobile ? 110 : 250,
            scale: isMobile ? 1.08 : 1.22,
            rotate: isLite ? 4 : 14,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              onToggle: (self) => {
                if (watermarkRef.current) {
                  watermarkRef.current.style.willChange = self.isActive ? 'transform' : 'auto';
                }
              },
            },
          });
        }

        // ─── 2. ARCH PORTAL & OSMIS WORDMARK COUNTER-DRIFT ───
        if (archWrapperRef.current) {
          gsap.to(archWrapperRef.current, {
            y: isMobile ? 42 : 110,
            scale: isMobile ? 0.94 : 0.86,
            opacity: 0.25,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              onToggle: (self) => {
                if (archWrapperRef.current) {
                  archWrapperRef.current.style.willChange = self.isActive ? 'transform, opacity' : 'auto';
                }
              },
            },
          });
        }

        if (titleRevealRef.current) {
          gsap.set(titleRevealRef.current, { clearProps: 'clipPath,opacity', force3D: true });
          gsap.to(titleRevealRef.current, {
            y: isMobile ? -50 : -140,
            scale: isMobile ? 0.94 : 0.88,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              onToggle: (self) => {
                if (titleRevealRef.current) {
                  titleRevealRef.current.style.willChange = self.isActive ? 'transform' : 'auto';
                }
              },
            },
          });
        }

        // ─── 3. SIX DIVISION ICONS SCATTER ON SCROLL ───
        const iconEls = heroEl.querySelectorAll<HTMLElement>('[data-hero-icon]');
        const desktopX = [-300, -195, -85, 90, 200, 305];
        const desktopY = [-255, 205, -220, 240, -280, 195];
        const desktopRot = [-22, 19, -17, 21, -20, 16];
        const desktopScale = [1.18, 0.84, 1.12, 0.86, 1.2, 0.88];

        const mobileX = [-90, -52, -20, 20, 54, 90];
        const mobileY = [-105, 88, -96, 102, -115, 82];
        const mobileRot = [-5, 4, -4, 5, -5, 4];

        iconEls.forEach((iconEl, idx) => {
          gsap.to(iconEl, {
            x: isMobile ? (mobileX[idx] ?? 0) : (desktopX[idx] ?? 0),
            y: isMobile ? (mobileY[idx] ?? 0) : (desktopY[idx] ?? 0),
            rotate: isLite ? (mobileRot[idx] ?? 3) : (desktopRot[idx] ?? 18),
            scale: isMobile ? 0.94 : (desktopScale[idx] ?? 1.1),
            opacity: 0.14,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              onToggle: (self) => {
                iconEl.style.willChange = self.isActive ? 'transform, opacity' : 'auto';
              },
            },
          });
        });

        // ─── 4. SCROLL CUE EXIT ───
        if (scrollBtnRef.current) {
          gsap.to(scrollBtnRef.current, {
            y: 36,
            opacity: 0,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: '30% top',
              scrub: true,
            },
          });
        }

        // ─── 5. DESKTOP MOUSE PARALLAX (≤ 20px, zero idle CPU) ───
        if (!isMobile && !isLite) {
          const farX = mouseFarRef.current
            ? gsap.quickTo(mouseFarRef.current, 'x', { duration: 0.75, ease: 'power3.out' })
            : null;
          const farY = mouseFarRef.current
            ? gsap.quickTo(mouseFarRef.current, 'y', { duration: 0.75, ease: 'power3.out' })
            : null;
          const nearX = mouseNearRef.current
            ? gsap.quickTo(mouseNearRef.current, 'x', { duration: 0.48, ease: 'power3.out' })
            : null;
          const nearY = mouseNearRef.current
            ? gsap.quickTo(mouseNearRef.current, 'y', { duration: 0.48, ease: 'power3.out' })
            : null;

          const handlePointerMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            const rect = heroEl.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
            const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

            farX?.(nx * 10);
            farY?.(ny * 8);
            nearX?.(nx * 18);
            nearY?.(ny * 14);
          };

          const handlePointerLeave = () => {
            farX?.(0);
            farY?.(0);
            nearX?.(0);
            nearY?.(0);
          };

          heroEl.addEventListener('pointermove', handlePointerMove, { passive: true });
          heroEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });

          return () => {
            heroEl.removeEventListener('pointermove', handlePointerMove);
            heroEl.removeEventListener('pointerleave', handlePointerLeave);
          };
        }
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        return setupHeroMotion(false);
      });

      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
        return setupHeroMotion(true);
      });
    }, heroRef);

    return () => {
      ctx.revert();
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    if (typeof window !== 'undefined' && window.__v5GoTo) {
      window.__v5GoTo(sectionId);
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.15 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const estYear = language === 'ar' ? '٢٠١٧' : '2017';
  const periodLabel = language === 'ar' ? toArabicNumerals('26 — 27') : '26 — 27';
  const divisions = HERO_DIVISIONS;

  return (
    <section id="hero" ref={heroRef} className={styles.hero}>
      {/* Far Depth Layer: Transparent Video Logo -> Subtle Static Watermark */}
      <div
        ref={mouseFarRef}
        className={`${styles.depthLayer} ${styles.depthLayerFar}`}
        aria-hidden="true"
      >
        <video
          ref={videoRef}
          src="/video_utama_alpha.webm"
          autoPlay
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className={styles.videoWatermark}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          onEnded={() => setVideoDone(true)}
          onError={() => setVideoDone(true)}
          style={{ opacity: !videoDone ? (isDark ? 0.14 : 0.22) : 0 }}
        />
        <img
          ref={watermarkRef}
          src="/logo_utama.png"
          alt="Watermark OSMIS"
          width={281}
          height={300}
          fetchPriority="high"
          decoding="async"
          aria-hidden="true"
          data-speed="0.65"
          data-speed-manual=""
          className={styles.watermark}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          style={{ opacity: videoDone ? (isDark ? 0.04 : 0.06) : 0 }}
        />
      </div>

      {/* Monumental Arch / Dome Gateway Portal */}
      <div
        ref={archWrapperRef}
        data-speed="0.88"
        data-speed-manual=""
        className={styles.archWrapper}
      >
        <div className={styles.archDome} aria-hidden="true">
          {/* Architectural 1px SVG Arch Frame (Outer & Inner Gateway Lines) */}
          <svg
            className={styles.archSvg}
            viewBox="0 0 640 760"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Outer Arch Line */}
            <path
              d="M 1 760 L 1 320 A 319 319 0 0 1 639 320 L 639 760"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className={styles.archStrokeOuter}
            />
            {/* Inner Architectural Inset Arch Line */}
            <path
              d="M 22 760 L 22 322 A 298 298 0 0 1 618 322 L 618 760"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className={styles.archStrokeInner}
            />
            {/* Keystone / Crown Axis Tick at Top of Dome */}
            <line
              x1="320"
              y1="1"
              x2="320"
              y2="22"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className={styles.archKeystone}
            />
            {/* Base Threshold Line */}
            <line
              x1="0"
              y1="759"
              x2="640"
              y2="759"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className={styles.archStrokeInner}
            />
          </svg>
        </div>

        {/* Centered Hero Identity Zone inside the Arch */}
        <div className={styles.identityCard}>
          <h1 className={styles.srOnly}>
            {t.osmisName} — {t.orgNameLong}
          </h1>

          {/* Stabilized Halftone Wordmark "OSMIS" */}
          <div
            className={styles.halftoneContainer}
            title="Sentuh atau klik tulisan OSMIS"
          >
            <div ref={titleRevealRef} data-speed="1.25" data-speed-manual="">
              <HalftoneWordmarkFooter
                heroMode={true}
                wordmark={t.osmisName || 'OSMIS'}
                dotGap={5}
                radius={85}
                crop={0.92}
                grain={0}
                interactive={true}
                height="clamp(110px, 15vw, 180px)"
              />
            </div>
          </div>

          {/* Architectural Divider Rule */}
          <div className={styles.archRule} aria-hidden="true" />

          {/* Solid Dark/Contrast Badge Pill: ORGANISASI MA'HAD IMAM SYAFI'I */}
          <div className={`${styles.orgBadge} mono-font`}>
            {t.orgNameLong.toUpperCase()}
          </div>

          {/* Period Label: EST. 2017 · 26 — 27 */}
          <p className={`${styles.periodMeta} mono-font`}>
            <span>
              {t.est} {estYear}
            </span>
            <span className={styles.metaDot} aria-hidden="true">
              ·
            </span>
            <span className={styles.periodYears}>{periodLabel}</span>
          </p>
        </div>
      </div>

      {/* Near Depth Layer: Division Icons Row (Kufic Calligraphy) below the Arch */}
      <div ref={mouseNearRef} style={{ position: 'relative', zIndex: 5 }}>
        <nav
          className={styles.divisionLogos}
          aria-label="Divisi OSMIS"
        >
          {divisions.map((div, idx) => {
            const translationKey = div.nameKey as keyof typeof t | undefined;
            const label =
              translationKey && typeof t[translationKey] === 'string'
                ? (t[translationKey] as string)
                : div.name;
            const speeds = [1.7, 0.72, 1.5, 0.8, 1.75, 0.68];
            return (
              <span
                key={div.id}
                data-hero-icon=""
                data-speed={speeds[idx] ?? 1.2}
                data-speed-manual=""
                className={styles.iconScrollWrap}
              >
                <span data-idle-icon="" className={styles.iconIdleWrap}>
                  <button
                    type="button"
                    className={styles.divLogoButton}
                    title={label}
                    aria-label={label}
                    onClick={() => scrollToSection('divisions')}
                  >
                    {div.icon && (
                      <img
                        src={div.icon}
                        alt={label}
                        width={42}
                        height={42}
                        decoding="async"
                        className={styles.divLogo}
                        draggable={false}
                      />
                    )}
                  </button>
                </span>
              </span>
            );
          })}
        </nav>
      </div>

      {/* Scroll CTA: + [ GULIR KE BAWAH ] + */}
      <button
        ref={scrollBtnRef}
        type="button"
        className={`${styles.scrollBtn} mono-font`}
        onClick={() => scrollToSection('introduction')}
      >
        <span className={styles.scrollCross} aria-hidden="true">
          +
        </span>
        <span>[ {t.heroScroll} ]</span>
        <span className={styles.scrollCross} aria-hidden="true">
          +
        </span>
      </button>
    </section>
  );
}
