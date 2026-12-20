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
  { id: 'keamanan', nameKey: 'divKeamanan', name: 'Keamanan', icon: '/amn.png' },
  { id: 'ibadah', nameKey: 'divIbadah', name: 'Ibadah', icon: '/ibadah.png' },
  { id: 'kebersihan_olahraga', nameKey: 'divKebersihan', name: 'Kebersihan dan Olahraga', icon: '/kebersihan-olahraga.png' },
  { id: 'kesehatan_dapur', nameKey: 'divKesehatan', name: 'Kesehatan dan Dapur', icon: '/kesehatan-dapur.png' },
  { id: 'bahasa', nameKey: 'divBahasa', name: 'Bahasa', icon: '/bahasa.png' },
  { id: 'sarpras', nameKey: 'divSarpras', name: 'Sarana dan Prasarana', icon: '/sarpras.png' },
];

export default function Hero() {
  const { t, language } = useLanguage();
  const { resolvedTheme } = useTheme();
  const { lenis } = useLenis();
  const [mounted, setMounted] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const watermarkRef = useRef<HTMLImageElement>(null);
  const archWrapperRef = useRef<HTMLDivElement>(null);
  const titleRevealRef = useRef<HTMLDivElement>(null);
  const scrollBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const setupHeroMotion = (isMobile: boolean) => {
        const isLite = Boolean(window.__osmisLowEnd) || isMobile;

        // Watermark deep parallax sink + gentle rotation (preserve CSS translate(-50%, -50%) centering)
        if (watermarkRef.current) {
          gsap.set(watermarkRef.current, { xPercent: -50, yPercent: -50, x: 0, y: 0, rotate: 0, scale: 1, force3D: true });
          gsap.to(watermarkRef.current, {
            y: isMobile ? 72 : 200,
            scale: isMobile ? 1.06 : 1.16,
            rotate: isLite ? 4 : 14,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        // Arch portal gently recedes as Visi & Misi rises below
        if (archWrapperRef.current) {
          gsap.to(archWrapperRef.current, {
            y: isMobile ? 24 : 70,
            scale: isMobile ? 0.95 : 0.89,
            opacity: 0.35,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        // OSMIS wordmark counter-drifts subtly for layered depth (ALWAYS 100% visible at scroll 0)
        if (titleRevealRef.current) {
          gsap.set(titleRevealRef.current, { clearProps: 'clipPath,opacity', force3D: true });
          gsap.to(titleRevealRef.current, {
            y: isMobile ? -22 : -62,
            scale: isMobile ? 0.96 : 0.92,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        // 6 division icons fan outward horizontally + float vertically at different speeds (transform only)
        const iconEls = heroEl.querySelectorAll<HTMLImageElement>('[data-hero-icon]');
        const desktopX = [-54, -30, -10, 12, 32, 56];
        const desktopY = [-64, 44, -46, 52, -68, 38];
        const desktopRot = [-16, 12, -10, 15, -14, 11];
        const mobileX = [-12, -4, 4, -4, 8, 12];
        const mobileY = [-16, 12, -12, 14, -18, 10];
        const mobileRot = [-5, 4, -3, 5, -4, 3];

        iconEls.forEach((iconEl, idx) => {
          gsap.to(iconEl, {
            x: isMobile ? (mobileX[idx] ?? 0) : (desktopX[idx] ?? 0),
            y: isMobile ? (mobileY[idx] ?? 10) : (desktopY[idx] ?? 30),
            rotate: isLite ? (mobileRot[idx] ?? 3) : (desktopRot[idx] ?? 6),
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        });

        // Scroll cue gracefully exits as user starts scrolling down
        if (scrollBtnRef.current) {
          gsap.to(scrollBtnRef.current, {
            y: 26,
            opacity: 0,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: '35% top',
              scrub: true,
            },
          });
        }
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        setupHeroMotion(false);
      });

      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
        setupHeroMotion(true);
      });
    }, heroRef);

    return () => {
      ctx.revert();
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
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
      {/* Background Watermark Layer (Static PNG logo — video disabled per no-video rule) */}
      <img
        ref={watermarkRef}
        src="/logo_utama.png"
        alt="Watermark OSMIS"
        width={281}
        height={300}
        fetchPriority="high"
        decoding="async"
        aria-hidden="true"
        className={styles.watermark}
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        style={{ opacity: isDark ? 0.08 : 0.12 }}
      />

      {/* Monumental Arch / Dome Gateway Portal */}
      <div ref={archWrapperRef} className={styles.archWrapper}>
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
            <div ref={titleRevealRef}>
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

      {/* Division Icons Row (Kufic Calligraphy) below the Arch */}
      <nav
        className={styles.divisionLogos}
        aria-label="Divisi OSMIS"
      >
        {divisions.map((div) => {
          const translationKey = div.nameKey as keyof typeof t | undefined;
          const label =
            translationKey && typeof t[translationKey] === 'string'
              ? (t[translationKey] as string)
              : div.name;
          return (
            <button
              key={div.id}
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
                  data-hero-icon=""
                  className={styles.divLogo}
                  draggable={false}
                />
              )}
            </button>
          );
        })}
      </nav>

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
