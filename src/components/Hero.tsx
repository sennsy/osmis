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
  const titleRevealRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    let revealPlayed = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    let onPreloaderDone: (() => void) | undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const setupHeroMotion = (isMobile: boolean) => {
        // Watermark slow scroll parallax (preserve CSS translate(-50%, -50%) centering)
        if (watermarkRef.current) {
          gsap.set(watermarkRef.current, { xPercent: -50, yPercent: -50, x: 0, y: 0 });
          gsap.to(watermarkRef.current, {
            y: isMobile ? 55 : 130,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        // 6 division icons parallax with different speeds and subtle rotation (transform only)
        const iconEls = heroEl.querySelectorAll<HTMLImageElement>('[data-hero-icon]');
        const desktopY = [-44, 32, -26, 40, -48, 28];
        const desktopRot = [-10, 8, -7, 11, -9, 6];
        const mobileY = [-14, 10, -8, 12, -16, 9];
        const mobileRot = [-4, 3, -3, 4, -4, 2];

        iconEls.forEach((iconEl, idx) => {
          const targetY = isMobile ? (mobileY[idx] ?? 10) : (desktopY[idx] ?? 30);
          const targetRot = isMobile ? (mobileRot[idx] ?? 3) : (desktopRot[idx] ?? 6);
          gsap.to(iconEl, {
            y: targetY,
            rotate: targetRot,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        });

        // OSMIS wordmark bottom-up mask reveal (separate inner wrapper so CSS float stays intact)
        if (titleRevealRef.current) {
          const playReveal = () => {
            if (revealPlayed || !titleRevealRef.current) return;
            revealPlayed = true;
            if (fallbackTimer) clearTimeout(fallbackTimer);
            gsap.to(titleRevealRef.current, {
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              opacity: 1,
              duration: isMobile ? 0.85 : 1.15,
              ease: 'expo.out',
            });
          };

          gsap.set(titleRevealRef.current, {
            clipPath: 'inset(100% 0% 0% 0%)',
            y: isMobile ? 18 : 28,
            opacity: 0.001,
          });

          if (window.__osmisPreloaderDone) {
            playReveal();
          } else {
            onPreloaderDone = () => playReveal();
            window.addEventListener('osmis:preloader-done', onPreloaderDone, { once: true });
            fallbackTimer = setTimeout(playReveal, 2500);
          }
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
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (onPreloaderDone) {
        window.removeEventListener('osmis:preloader-done', onPreloaderDone);
      }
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
      <div className={styles.archWrapper}>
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
