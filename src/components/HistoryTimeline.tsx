"use client";

import React, { useMemo, useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from './LanguageProvider';
import { useOsmisData } from '../lib/storage';
import styles from './HistoryTimeline.module.css';
import { toArabicNumerals } from '../utils/arabicNumerals';
import { MatchboxCarousel, type MatchboxItem } from './ui/matchbox-carousel';
import { bindWordScatterReveal } from '../lib/scrollMotion';

gsap.registerPlugin(ScrollTrigger);

type StructureRow = { role: string; roleAr?: string; members: string[] };

const PHOTO_2026_2027 = '/assets/aistudio/MVIMG_20260725_212959_1_b6359f91.jpg';

const SLEEVE_TINTS = [
  '#163828', // Deep OSMIS Green
  '#2F4B7C', // Archive Slate Blue
  '#C8553D', // Terracotta
  '#5A7D5A', // Sage Green
  '#8C5A18', // Warm Ochre
  '#1F1D1B', // Charcoal Ink
  '#3E8A95', // Teal Archive
  '#6E473B', // Umber
  '#224434', // Forest Green
  '#163828', // 2026-2027 Deep OSMIS Green
];

export default function HistoryTimeline() {
  const { t, language } = useLanguage();
  const { data } = useOsmisData();
  const periods = data.periods;

  // Pastikan hanya periode 2026–2027 (yang mengandung '2027') yang menjadi default & menampilkan foto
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
          // Desktop: unpinned opposing parallax (prevents clipping MatchboxCarousel on shorter viewports)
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
            { x: 64, y: 52, scale: 0.94, opacity: 0.72, force3D: true },
            {
              x: 0,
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
              { x: -80, opacity: 0.08, force3D: true },
              {
                x: 80,
                opacity: 0.15,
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
          if (stageEl) {
            gsap.fromTo(
              stageEl,
              { y: 36, scale: 0.95, opacity: 0.78, force3D: true },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                ease: 'power3.out',
                force3D: true,
                scrollTrigger: {
                  trigger: stageEl,
                  start: 'top 95%',
                  end: 'top 58%',
                  scrub: true,
                },
              }
            );
          }
        }

        // 2026–2027 board photo: crisp reveal without cropping group edges/faces
        const photoBoxes = section.querySelectorAll<HTMLElement>('[data-board-photo]');
        photoBoxes.forEach((box) => {
          const innerImg = box.querySelector<HTMLImageElement>('img');
          gsap.fromTo(
            box,
            {
              scale: isMobile ? 0.92 : 0.86,
              rotate: isMobile ? -1.5 : -4,
              clipPath: 'inset(6% 4% 6% 4% round 12px)',
              opacity: 0.65,
              force3D: true,
            },
            {
              scale: 1,
              rotate: 0,
              clipPath: 'inset(0% 0% 0% 0% round 10px)',
              opacity: 1,
              ease: 'expo.out',
              force3D: true,
              scrollTrigger: {
                trigger: box,
                start: 'top 95%',
                end: 'top 62%',
                scrub: true,
                onToggle: (self) => {
                  box.style.willChange = self.isActive ? 'transform, clip-path, opacity' : 'auto';
                },
              },
            }
          );

          if (innerImg) {
            gsap.fromTo(
              innerImg,
              { scale: 1.06, y: isMobile ? -6 : -10, force3D: true },
              {
                scale: 1,
                y: isMobile ? 6 : 10,
                ease: 'none',
                force3D: true,
                scrollTrigger: {
                  trigger: section,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            );
          }
        });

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
    const raw = p?.year || '2026-2027';
    return language === 'ar' ? toArabicNumerals(raw) : raw;
  }, [periods, selectedIdx, defaultIdx, language]);

  const matchboxItems: MatchboxItem[] = useMemo(() => {
    return periods.map((period: any, pIndex: number) => {
      // Hanya 2026-2027 yang menampilkan foto (2025-2026 tidak boleh menampilkan foto)
      const periodIs2627 = Boolean(period.year?.includes('2027'));
      const yearLabel = language === 'ar' ? toArabicNumerals(period.year) : period.year;
      const leaderName = period.leader
        ? language === 'ar' && period.leaderAr
          ? period.leaderAr
          : period.leader
        : t.comingSoon;
      const periodStructure: StructureRow[] | undefined = period.structure;

      return {
        title: yearLabel,
        detail: `${language === 'ar' ? 'الرئيس' : language === 'en' ? 'President' : 'Ketua'}: ${leaderName}`,
        alt: `Kepengurusan OSMIS ${period.year}`,
        tint: SLEEVE_TINTS[pIndex % SLEEVE_TINTS.length],
        src: periodIs2627 ? PHOTO_2026_2027 : undefined,
        content: (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              minHeight: '100%',
              padding: 'clamp(10px, 1.8vw, 16px) clamp(12px, 2vw, 20px) clamp(14px, 2.2vw, 22px)',
              boxSizing: 'border-box',
              gap: 'clamp(10px, 1.6vw, 16px)',
              background: '#FAF6EE',
            }}
          >
            {/* Khusus 2026-2027: foto dibuat penuh (full width tanpa sisa ruang hijau di kiri/kanan) */}
            {periodIs2627 && (
              <div
                data-board-photo=""
                className={styles.photoRevealBox}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={PHOTO_2026_2027}
                  alt={`Foto Pengurus OSMIS ${period.year}`}
                  width={1280}
                  height={960}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: '100%',
                    height: 'auto',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: '10px',
                    bottom: '10px',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    background: 'rgba(22, 56, 40, 0.9)',
                    color: '#FAF6EE',
                    fontSize: 'clamp(9.5px, 0.9vw, 12.5px)',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  FOTO PENGURUS {yearLabel}
                </div>
              </div>
            )}
            {!periodIs2627 && (
              <div
                style={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  background: 'rgba(140, 90, 24, 0.12)',
                  border: '1px dashed rgba(140, 90, 24, 0.45)',
                  color: '#8c5a18',
                  fontSize: 'clamp(10px, 0.92vw, 12px)',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                {language === 'ar'
                  ? 'أرشيف الصور قريباً'
                  : language === 'en'
                    ? 'Photo archive coming soon'
                    : 'Arsip foto menyusul'}
              </div>
            )}

            {/* Header Susunan Struktur — disusun ke bawah agar lega & tidak terpotong */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                width: '100%',
                boxSizing: 'border-box',
                borderBottom: '2px solid rgba(22, 56, 40, 0.2)',
                paddingBottom: '8px',
              }}
            >
              <div
                style={{
                  fontSize: 'clamp(12px, 1.25vw, 18px)',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: '#163828',
                  lineHeight: 1.3,
                }}
              >
                SUSUNAN STRUKTUR PENGURUS {yearLabel}
              </div>
              <div
                style={{
                  fontSize: 'clamp(11.5px, 1.1vw, 16px)',
                  fontWeight: 700,
                  color: '#8c5a18',
                  lineHeight: 1.35,
                }}
              >
                {language === 'ar' ? 'الرئيس' : language === 'en' ? 'President' : 'Ketua'}: {leaderName}
              </div>
            </div>

            {/* Daftar Susunan Pengurus — disusun 1 kolom penuh ke bawah */}
            {periodStructure && periodStructure.length > 0 ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                {periodStructure.map((row, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      padding: 'clamp(8px, 1.2vw, 12px) clamp(10px, 1.5vw, 16px)',
                      borderRadius: '8px',
                      background: 'rgba(22, 56, 40, 0.055)',
                      borderLeft: '4px solid #163828',
                      boxSizing: 'border-box',
                      width: '100%',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 'clamp(10.5px, 1.02vw, 14.5px)',
                        fontWeight: 800,
                        letterSpacing: '0.07em',
                        color: '#8c5a18',
                        textTransform: 'uppercase',
                        lineHeight: 1.3,
                      }}
                    >
                      {language === 'ar' && row.roleAr ? row.roleAr : row.role}
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                      }}
                    >
                      {row.members.map((member, mIdx) => (
                        <div
                          key={mIdx}
                          style={{
                            fontSize: 'clamp(11.5px, 1.15vw, 16.5px)',
                            lineHeight: 1.4,
                            color: '#141e17',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'baseline',
                            gap: '6px',
                          }}
                        >
                          {row.members.length > 1 && (
                            <span
                              style={{
                                color: '#8c5a18',
                                fontSize: '0.85em',
                                fontWeight: 800,
                                flexShrink: 0,
                              }}
                            >
                              •
                            </span>
                          )}
                          <span>{member}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 'clamp(14px, 1.15vw, 16.5px)', opacity: 0.78 }}>
                {language === 'ar'
                  ? 'بيانات هيكل الإدارة غير متوفرة بعد'
                  : language === 'en'
                    ? 'Committee structure data is not yet available'
                    : 'Data susunan pengurus belum tersedia'}
              </div>
            )}
          </div>
        ),
      };
    });
  }, [periods, language, t]);

  return (
    <section ref={sectionRef} id="history" className={styles.section}>
      {/* Giant opposing year watermark driven by pinned scrub */}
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

        <div ref={stageRef} className={styles.desktopTimeline}>
          <MatchboxCarousel
            items={matchboxItems}
            defaultIndex={defaultIdx}
            activeIndex={selectedIdx}
            onIndexChange={(idx) => {
              selectedIdxRef.current = idx;
              setSelectedIdx(idx);
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('v5:stepchange'));
              }
            }}
            autoplay={false}
            label={t.historyJourney || 'Perjalanan OSMIS'}
            className={styles.matchboxStage}
          />
        </div>
      </div>
    </section>
  );
}

