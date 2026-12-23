"use client";

import React, { useState, useMemo, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { useLanguage } from '../../components/LanguageProvider';
import { useOsmisData } from '../../lib/storage';
import { ArrowLeft, ArrowUpDown } from 'lucide-react';
import { toArabicNumerals } from '../../utils/arabicNumerals';
import { getImageUrl, getHighResImageUrl } from '../../utils/driveImages';
import {
  PerspectiveTunnelHero,
  type TunnelImageItem,
} from '../../components/ui/perspective-tunnel-hero';
import {
  Gallery,
  GalleryGrid,
  GalleryImage,
} from '@/components/ui/shared-element-gallery';
import styles from './page.module.css';

const Lightbox = dynamic(() => import('../../components/Lightbox'), { ssr: false });

// Chronological order of categories from oldest event (2025) to newest event (2026-2027)
const CHRONOLOGICAL_CATEGORY_ORDER: string[] = [
  'classmeetings1', // Agustusan 2025
  'isfc2025', // ISFC 2025
  'classmeeting-s1-25-26-', // Classmeeting S1 (25/26)
  'dokumentasiosmis', // Dokumentasi OSMIS
  'pelantikan2627', // Pelantikan OSMIS 26-27
  'latihan-dasar-kepemimpinan-siswa-ldks-', // LDKS
  'classmeetings2', // Classmeeting S2 (25/26)
  'agustusan', // Agustusan 2026
  'dokumentasi-osmis-26-27', // Dokumentasi OSMIS 26-27
  'classmeeting-s1-26-27', // Classmeeting S1 (26/27)
];

export default function FullGalleryPage() {
  const { t, language } = useLanguage();
  const { data } = useOsmisData();
  const galleryCategories = data.gallery;

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'oldest' | 'newest'>('oldest');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(28);
  const [showAllFilters, setShowAllFilters] = useState<boolean>(false);
  const [isGalleryUnlocked, setIsGalleryUnlocked] = useState<boolean>(false);
  const observerRef = useRef<HTMLDivElement | null>(null);
  const fullGallerySectionRef = useRef<HTMLDivElement | null>(null);

  const displayedIds = useMemo(() => {
    let rawIds: string[] = [];
    if (activeCategory === 'all') {
      const sortedCats = [...galleryCategories].sort((a, b) => {
        const idxA = CHRONOLOGICAL_CATEGORY_ORDER.indexOf(a.id);
        const idxB = CHRONOLOGICAL_CATEGORY_ORDER.indexOf(b.id);
        const rankA = idxA === -1 ? CHRONOLOGICAL_CATEGORY_ORDER.length : idxA;
        const rankB = idxB === -1 ? CHRONOLOGICAL_CATEGORY_ORDER.length : idxB;
        return rankA - rankB;
      });
      rawIds = sortedCats.flatMap((c) => c.ids || []);
    } else {
      rawIds = galleryCategories.find((c) => c.id === activeCategory)?.ids || [];
    }
    // Deduplicate IDs so layoutId is always unique in the shared-element gallery
    const uniqueIds = Array.from(new Set(rawIds.filter(Boolean)));
    return sortOrder === 'newest' ? [...uniqueIds].reverse() : uniqueIds;
  }, [activeCategory, galleryCategories, sortOrder]);

  // Build 3D Tunnel images from the website's Google Drive gallery IDs
  const tunnelData = useMemo(() => {
    const items: (TunnelImageItem & { driveId: string })[] = [];
    galleryCategories.forEach((cat) => {
      const catKey = `cat${cat.id.charAt(0).toUpperCase() + cat.id.slice(1)}`;
      let catDisplayName = (t as any)[catKey] || cat.name.toUpperCase();
      if (language === 'en' && (cat as any).customNameEn)
        catDisplayName = (cat as any).customNameEn;
      if (language === 'ar' && (cat as any).customNameAr)
        catDisplayName = (cat as any).customNameAr;

      (cat.ids || []).slice(0, 2).forEach((id: string) => {
        if (id && !items.some((existing) => existing.driveId === id)) {
          items.push({
            driveId: id,
            src: getImageUrl(id, 's800'),
            title: catDisplayName,
          });
        }
      });
    });

    const allIds = galleryCategories.flatMap((c) => c.ids || []);
    for (const id of allIds) {
      if (items.length >= 12) break;
      if (id && !items.some((existing) => existing.driveId === id)) {
        items.push({
          driveId: id,
          src: getImageUrl(id, 's800'),
          title: t.archiveTitle || 'ARSIP OSMIS',
        });
      }
    }

    return items.slice(0, 12);
  }, [galleryCategories, language, t]);

  const visibleIds = displayedIds.slice(0, visibleCount);

  React.useEffect(() => {
    setVisibleCount(28);
  }, [activeCategory]);

  React.useEffect(() => {
    if (!isGalleryUnlocked) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < displayedIds.length) {
          setVisibleCount((prev) => prev + 24);
        }
      },
      { rootMargin: '180px' }
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => observer.disconnect();
  }, [isGalleryUnlocked, visibleCount, displayedIds.length]);

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const handleUnlockAndScrollToGallery = useCallback(() => {
    setIsGalleryUnlocked(true);
    setTimeout(() => {
      fullGallerySectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, []);

  const activeCategoryLabel = useMemo(() => {
    if (activeCategory === 'all') return t.allCategories;
    const cat = galleryCategories.find((c) => c.id === activeCategory);
    if (!cat) return '';
    if (language === 'en' && (cat as any).customNameEn)
      return (cat as any).customNameEn;
    if (language === 'ar' && (cat as any).customNameAr)
      return (cat as any).customNameAr;
    return (
      (t as any)[`cat${cat.id.charAt(0).toUpperCase() + cat.id.slice(1)}`] ||
      cat.name.toUpperCase()
    );
  }, [activeCategory, galleryCategories, language, t]);

  const subtitleText =
    language === 'ar'
      ? 'تجربة معرض صور متميزة مع انتقالات سلسة. انقر على أي صورة للتكبير، واسحب عمودياً للإغلاق.'
      : language === 'en'
        ? 'A curated photo archive with seamless shared-element transitions. Tap any image to expand, drag vertically to dismiss.'
        : 'Pengalaman dokumentasi foto dengan transisi shared-element yang mulus. Klik foto untuk memperbesar, geser vertikal untuk menutup.';

  return (
    <div className={styles.page}>
      {/* Floating Back to Home Icon-Only Liquid Glass Button */}
      <div
        style={{
          position: 'fixed',
          top: '88px',
          left: '24px',
          zIndex: 80,
        }}
      >
        <button
          onClick={() =>
            window.history.length > 1
              ? window.history.back()
              : (window.location.href = '/')
          }
          aria-label={t.backToHome || 'Kembali'}
          title={t.backToHome || 'Kembali'}
          style={{
            width: '46px',
            height: '46px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background:
              'linear-gradient(135deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.10) 55%, rgba(255, 255, 255, 0.18) 100%)',
            backdropFilter: 'blur(22px) saturate(190%)',
            WebkitBackdropFilter: 'blur(22px) saturate(190%)',
            border: '1px solid rgba(255, 255, 255, 0.38)',
            color: 'var(--text-color)',
            borderRadius: '9999px',
            cursor: 'pointer',
            boxShadow:
              '0 10px 30px rgba(0, 0, 0, 0.18), inset 0 1.5px 1px rgba(255, 255, 255, 0.55), inset 0 -1px 1px rgba(255, 255, 255, 0.15)',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          }}
        >
          <ArrowLeft size={20} strokeWidth={2.2} />
        </button>
      </div>

      {/* 3D Perspective Tunnel Hero (Immersive Scroll) */}
      <PerspectiveTunnelHero
        images={tunnelData}
        eyebrow="ARSIP DOKUMENTASI // OSMIS MA’HAD AL-FARUQ"
        titleLine1={
          language === 'ar'
            ? 'استكشف'
            : language === 'en'
              ? 'INTO THE'
              : 'LORONG'
        }
        titleLine2={
          language === 'ar'
            ? 'المعرض الكامل'
            : language === 'en'
              ? 'ARCHIVE.'
              : 'ARSIP OSMIS.'
        }
        subtitle={
          language === 'ar'
            ? 'قم بالتمرير عبر نفق الصور ثلاثي الأبعاد لفتح المعرض الكامل أدناه.'
            : language === 'en'
              ? 'Scroll your trackpad or mouse wheel through the 3D photo corridor to unlock the full gallery below.'
              : 'Scroll mouse atau usap layar menembus lorong foto 3D hingga selesai untuk membuka seluruh galeri di bawah.'
        }
        scrollPromptLabel={
          language === 'ar'
            ? 'مرر للاستكشاف'
            : language === 'en'
              ? 'Scroll to Explore'
              : 'Scroll untuk Menjelajah'
        }
        ctaLabel={
          language === 'ar'
            ? 'انتقل إلى المعرض الكامل ↓'
            : language === 'en'
              ? 'ENTER FULL GALLERY ↓'
              : 'MENUJU GALERI LENGKAP ↓'
        }
        onTunnelComplete={handleUnlockAndScrollToGallery}
        onExploreClick={handleUnlockAndScrollToGallery}
        onSelectImage={(idx) => {
          const item = tunnelData[idx];
          if (!item) return;
          const allIndex = displayedIds.indexOf(item.driveId);
          openLightbox(allIndex >= 0 ? allIndex : 0);
        }}
      />

      {/* Full Gallery Grid Section — Unlocked after scrolling the 3D Tunnel, using Shared-Element Gallery */}
      {isGalleryUnlocked && (
        <motion.div
          ref={fullGallerySectionRef}
          className={styles.container}
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Header following GalleryDemo aesthetic */}
          <header
            style={{
              marginBottom: '3.25rem',
              textAlign: 'left',
              maxWidth: '100%',
            }}
          >
            <p
              className="mono-font"
              style={{
                fontSize: '0.78rem',
                color: 'var(--osmis-yellow)',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: '0.6rem',
              }}
            >
              {activeCategoryLabel}
            </p>
            <h1
              className="display-font"
              style={{
                fontSize: 'clamp(2.4rem, 5vw, 3.6rem)',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'var(--osmis-green)',
                lineHeight: 1.08,
                marginBottom: '0.85rem',
              }}
            >
              {t.archiveTitle}
            </h1>
            <p
              style={{
                fontSize: '1.08rem',
                lineHeight: 1.6,
                color: 'var(--text-color)',
                opacity: 0.78,
                maxWidth: '42rem',
              }}
            >
              {subtitleText}
            </p>

            {/* Category Filter Tabs */}
            <div
              className={`${styles.filterTabs} ${
                !showAllFilters ? styles.collapsed : ''
              }`}
              style={{ justifyContent: 'flex-start', marginTop: '1.75rem' }}
            >
              <button
                className={`${styles.tabBtn} ${
                  activeCategory === 'all' ? styles.activeTab : ''
                } mono-font`}
                onClick={() => setActiveCategory('all')}
              >
                {t.all}
              </button>
              {galleryCategories.map((cat) => {
                const catKey = `cat${
                  cat.id.charAt(0).toUpperCase() + cat.id.slice(1)
                }`;
                let displayName = (t as any)[catKey] || cat.name;
                if (language === 'en' && (cat as any).customNameEn)
                  displayName = (cat as any).customNameEn;
                if (language === 'ar' && (cat as any).customNameAr)
                  displayName = (cat as any).customNameAr;
                return (
                  <button
                    key={cat.id}
                    className={`${styles.tabBtn} ${
                      activeCategory === cat.id ? styles.activeTab : ''
                    } mono-font`}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    {displayName}
                  </button>
                );
              })}

              <button
                className={`${styles.tabBtn} ${styles.moreBtn} mono-font`}
                onClick={() => setShowAllFilters(!showAllFilters)}
              >
                {showAllFilters
                  ? t.showLess || '- Lebih Sedikit'
                  : t.showMore || '+ Lainnya'}
              </button>
            </div>

            {/* Sort by Date Controls (Oldest -> Newest / Newest -> Oldest) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.6rem',
                marginTop: '1rem',
              }}
            >
              <span
                className="mono-font"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.75rem',
                  opacity: 0.7,
                  marginRight: '0.25rem',
                }}
              >
                <ArrowUpDown size={13} />
                {language === 'ar'
                  ? 'الترتيب:'
                  : language === 'en'
                    ? 'SORT BY DATE:'
                    : 'URUTKAN TANGGAL:'}
              </span>
              <button
                type="button"
                className={`${styles.tabBtn} ${
                  sortOrder === 'oldest' ? styles.activeTab : ''
                } mono-font`}
                style={{ padding: '0.38rem 0.95rem', fontSize: '0.75rem' }}
                onClick={() => setSortOrder('oldest')}
              >
                {language === 'ar'
                  ? 'الأقدم ← الأحدث'
                  : language === 'en'
                    ? 'Oldest → Newest'
                    : 'Terlama → Terbaru'}
              </button>
              <button
                type="button"
                className={`${styles.tabBtn} ${
                  sortOrder === 'newest' ? styles.activeTab : ''
                } mono-font`}
                style={{ padding: '0.38rem 0.95rem', fontSize: '0.75rem' }}
                onClick={() => setSortOrder('newest')}
              >
                {language === 'ar'
                  ? 'الأحدث ← الأقدم'
                  : language === 'en'
                    ? 'Newest → Oldest'
                    : 'Terbaru → Terlama'}
              </button>
            </div>
          </header>

          {/* Gallery Grid — clicking any image opens Fullscreen MorphGallery */}
          <Gallery>
            <GalleryGrid>
              {visibleIds.map((driveId, idx) => {
                const numLabel =
                  language === 'ar'
                    ? toArabicNumerals((idx + 1).toString().padStart(2, '0'))
                    : (idx + 1).toString().padStart(2, '0');
                return (
                  <GalleryImage
                    key={`${activeCategory}-${sortOrder}-${driveId}`}
                    id={`${activeCategory}-${sortOrder}-${driveId}`}
                    src={getImageUrl(driveId, 's800')}
                    downloadUrl={getHighResImageUrl(driveId)}
                    badge={numLabel}
                    alt={`OSMIS Gallery ${idx + 1}`}
                    onImageClick={() => openLightbox(idx)}
                  />
                );
              })}
            </GalleryGrid>
          </Gallery>

          {visibleCount < displayedIds.length && (
            <div
              ref={observerRef}
              style={{
                height: '50px',
                margin: '2rem 0',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <div className={styles.loader}></div>
            </div>
          )}

          {/* Back to Top Button */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            style={{
              position: 'fixed',
              bottom: '2rem',
              right: '2rem',
              background: 'var(--text-color)',
              color: 'var(--bg-color)',
              width: '45px',
              height: '45px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              zIndex: 90,
            }}
            title="Kembali ke atas"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </motion.div>
      )}

      <Lightbox
        ids={displayedIds}
        currentIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={closeLightbox}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}
