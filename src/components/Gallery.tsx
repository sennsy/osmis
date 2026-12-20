"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from './LanguageProvider';
import { useOsmisData } from '../lib/storage';
import { toArabicNumerals } from '../utils/arabicNumerals';
import { getImageUrl } from '../utils/driveImages';
import GlassFolder, {
  type ArtPreset,
  type FolderFile,
} from './ui/glass-folder-cards';
import { bindWordScatterReveal } from '../lib/scrollMotion';
import { ArrowUpRight, FolderOpen } from 'lucide-react';
import styles from './Gallery.module.css';

gsap.registerPlugin(ScrollTrigger);

const Lightbox = dynamic(() => import('./Lightbox'), { ssr: false });

const ART_CYCLE: ArtPreset[] = ['verdant', 'aurora', 'dusk', 'ember', 'glacier'];

export default function Gallery() {
  const { t, language } = useLanguage();
  const { data } = useOsmisData();
  const router = useRouter();

  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [folderWidth, setFolderWidth] = useState(320);
  const [isMobileView, setIsMobileView] = useState(false);

  // Lightbox state: holds the active list of Drive IDs and the selected index
  const [lightboxState, setLightboxState] = useState<{
    ids: string[];
    index: number;
  } | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkTheme = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      setIsDarkTheme(theme === 'dark');
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const handleResize = () => {
      const vw = window.innerWidth;
      if (vw < 768) {
        setIsMobileView(true);
        // Fit 2 folders per row cleanly with 0.75rem container padding and 0.65rem grid gap
        const twoColWidth = Math.floor((vw - 38) / 2);
        setFolderWidth(Math.max(136, Math.min(220, twoColWidth)));
      } else {
        setIsMobileView(false);
        setFolderWidth(330);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const foldersData = useMemo(() => {
    return (data.gallery || []).map((cat, idx) => {
      const catKey = `cat${cat.id.charAt(0).toUpperCase() + cat.id.slice(1)}`;
      let displayName = (t as any)[catKey] || cat.name;
      if (language === 'en' && (cat as any).customNameEn) {
        displayName = (cat as any).customNameEn;
      }
      if (language === 'ar' && (cat as any).customNameAr) {
        displayName = (cat as any).customNameAr;
      }

      const validIds = (cat.ids || []).filter(Boolean);
      // Pick up to 4 representative Drive images for the folder's fanned sheets
      const sampleIds = validIds.slice(0, 4);

      const files: FolderFile[] = sampleIds.map((driveId, fIdx) => {
        const numStr = (fIdx + 1).toString().padStart(2, '0');
        return {
          name: `${displayName} #${language === 'ar' ? toArabicNumerals(numStr) : numStr}`,
          meta: 'DRIVE · FOTO',
          image: getImageUrl(driveId, 's400'),
        };
      });

      const countStr =
        language === 'ar'
          ? `${toArabicNumerals(validIds.length.toString())} صورة`
          : language === 'en'
            ? `${validIds.length} Photos`
            : `${validIds.length} Foto Dokumentasi`;

      const coverImage = validIds[0] ? getImageUrl(validIds[0], 's600') : undefined;

      return {
        id: cat.id,
        displayName,
        countStr,
        coverImage,
        art: ART_CYCLE[idx % ART_CYCLE.length],
        seed: idx * 7 + 3,
        files,
        allIds: validIds,
      };
    });
  }, [data.gallery, language, t]);

  const hintText =
    language === 'ar'
      ? 'مرر المؤشر للإمالة · انقر لفتح المجلد · انقر على الصورة لعرضها بملء الشاشة'
      : language === 'en'
        ? 'Hover to lean · Click folder to open · Click any photo for fullscreen'
        : 'Arahkan kursor untuk mengintip · Klik folder untuk membuka · Klik foto untuk layar penuh';

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      const setupGallery = (isMobile: boolean) => {
        const cleanups: Array<() => void> = [];

        if (headingRef.current) {
          const revert = bindWordScatterReveal(headingRef.current, isMobile, undefined, {
            trigger: section,
            start: 'top 92%',
            end: isMobile ? 'top 52%' : 'top 38%',
            seedOffset: 15,
          });
          if (revert) cleanups.push(revert);
        }

        const cells = section.querySelectorAll<HTMLElement>('[data-gallery-cell]');
        cells.forEach((cell, idx) => {
          const col = isMobile ? idx % 2 : idx % 3;
          // Odd visual columns (0, 2 on desktop; 0 on mobile) move MUCH faster than even columns
          const isFastCol = col % 2 === 0;
          const startY = isMobile ? (isFastCol ? 84 : 38) : isFastCol ? 185 : 85;
          const endY = isMobile ? (isFastCol ? -52 : -22) : isFastCol ? -140 : -55;
          const startRot = isMobile ? (col === 0 ? -2 : 2) : [-6.5, 4.5, -5.5][col];
          const exitX = isMobile ? 0 : [-120, 0, 120][col];
          const exitRot = isMobile ? 0 : [-7, 0, 7][col];

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: cell,
              start: 'top 98%',
              end: 'bottom 8%',
              scrub: true,
              onToggle: (self) => {
                cell.style.willChange = self.isActive ? 'transform, opacity' : 'auto';
              },
            },
          });

          tl.fromTo(
            cell,
            { y: startY, rotate: startRot, scale: isMobile ? 0.94 : 0.89, force3D: true },
            { y: 0, rotate: 0, scale: 1, duration: 0.48, ease: 'power3.out', force3D: true }
          )
            .to(cell, { y: endY * 0.4, duration: 0.24, ease: 'none', force3D: true })
            .to(cell, {
              x: exitX,
              y: endY,
              rotate: exitRot,
              opacity: isMobile ? 0.92 : idx % 2 === 0 ? 0.62 : 0.9,
              duration: 0.28,
              ease: 'power2.in',
              force3D: true,
            });
        });

        return () => {
          cleanups.forEach((fn) => fn());
        };
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => setupGallery(false));
      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => setupGallery(true));
    }, sectionRef);

    return () => ctx.revert();
  }, [foldersData.length, t.archiveTitle]);

  return (
    <section ref={sectionRef} id="gallery" className={styles.section}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 ref={headingRef} className="display-font">{t.archiveTitle}</h2>
          <p
            className="mono-font"
            style={{
              marginTop: '0.75rem',
              color: 'var(--osmis-yellow)',
              letterSpacing: '0.12em',
            }}
          >
            {t.allCategories}
          </p>
          <p className={styles.helperHint}>{hintText}</p>
        </div>

        {/* Glass Folder Cards Grid populated with Google Drive photos */}
        <div ref={gridRef} className={styles.foldersGrid}>
          {foldersData.map((folder, idx) => (
            <div key={folder.id} data-gallery-cell="" className={styles.folderCell}>
              <GlassFolder
                label={folder.displayName}
                meta={folder.countStr}
                tone={isDarkTheme ? 'dark' : idx % 2 === 1 ? 'dark' : 'light'}
                art={folder.art}
                seed={folder.seed}
                image={folder.coverImage}
                files={folder.files}
                action="more"
                labelPlacement="bottom-left"
                defaultOpen={!isMobileView && idx === 0}
                width={folderWidth}
                appear={true}
                appearDelay={idx * 110}
                onFileSelect={(_file, fileIndex) => {
                  if (folder.allIds.length > 0) {
                    setLightboxState({
                      ids: folder.allIds,
                      index: Math.min(fileIndex, folder.allIds.length - 1),
                    });
                  }
                }}
                menu={[
                  {
                    label:
                      language === 'en'
                        ? 'View Category Fullscreen'
                        : 'Lihat Fullscreen Kategori Ini',
                    onSelect: () => {
                      if (folder.allIds.length > 0) {
                        setLightboxState({
                          ids: folder.allIds,
                          index: 0,
                        });
                      }
                    },
                  },
                  {
                    label:
                      language === 'en'
                        ? 'Explore Full Gallery'
                        : 'Lihat Galeri Selengkapnya',
                    onSelect: () => {
                      router.push('/gallery');
                    },
                  },
                ]}
              />
            </div>
          ))}
        </div>

        {/* Preserved "Lihat Galeri Selengkapnya / Jelajahi Semua Galeri" Button */}
        <div className={styles.loadMoreContainer}>
          <Link href="/gallery" className={styles.loadMoreBtn}>
            <FolderOpen size={17} />
            <span className="mono-font">[ {t.exploreGallery} ]</span>
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>

      <Lightbox
        ids={lightboxState?.ids ?? []}
        currentIndex={lightboxState?.index ?? 0}
        isOpen={lightboxState !== null}
        onClose={() => setLightboxState(null)}
        onNavigate={(nextIdx) =>
          setLightboxState((prev) =>
            prev ? { ...prev, index: nextIdx } : null
          )
        }
      />
    </section>
  );
}
