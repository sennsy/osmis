"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useTheme } from 'next-themes';
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  ChevronDown,
  Film,
  Gamepad2,
  Globe,
  Languages,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useLanguage } from '../../components/LanguageProvider';
import { useOsmisData } from '../../lib/storage';
import { getHighResImageUrl, getImageUrl } from '../../utils/driveImages';
import { toArabicNumerals } from '../../utils/arabicNumerals';

type AnyRecord = Record<string, any>;

function getInitials(name: string): string {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'O';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function LeaderPortrait({ name, image }: { name: string; image?: string }) {
  const [failed, setFailed] = useState(false);
  const src = image ? getImageUrl(image, 's600') : '';

  if (!src || failed) {
    return (
      <div className="v2-leader-photo" aria-hidden="true">
        <span className="v2-monogram">{getInitials(name)}</span>
      </div>
    );
  }

  return (
    <div className="v2-leader-photo">
      <img
        src={src}
        alt={name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

const GAMES = [
  {
    title: 'Happy Ngetik Sayy',
    subtitle: 'Latihan kecepatan mengetik santri (disarankan di desktop/keyboard fisik)',
    href: '/happy-ngetik-sayy.html',
    tag: 'TYPING · PC',
  },
  {
    title: 'Wong Tersakiti Bross',
    subtitle: 'Platformer arcade retro ringan di browser',
    href: '/wong-tersakiti-bross.html',
    tag: 'PLATFORMER',
  },
  {
    title: 'HTS',
    subtitle: 'Mini game interaktif koleksi OSMIS',
    href: '/hts.html',
    tag: 'ARCADE',
  },
];

export default function V2Page() {
  const { t, language, setLanguage } = useLanguage();
  const { data } = useOsmisData();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeYearIndex, setActiveYearIndex] = useState<number>(0);
  const [openDivisionId, setOpenDivisionId] = useState<string | null>(null);
  const [activeGalleryCat, setActiveGalleryCat] = useState<string>('all');
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [isGamesOpen, setIsGamesOpen] = useState(false);
  const hasInitYear = useRef(false);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language, mounted]);

  const periodsList = useMemo<AnyRecord[]>(
    () => (Array.isArray(data.periods) ? (data.periods as AnyRecord[]) : []),
    [data.periods]
  );

  useEffect(() => {
    if (!hasInitYear.current && periodsList.length > 0) {
      hasInitYear.current = true;
      setActiveYearIndex(periodsList.length - 1);
    }
  }, [periodsList.length]);

  const divisionsList = useMemo<AnyRecord[]>(
    () => (Array.isArray(data.organization?.divisions) ? (data.organization.divisions as AnyRecord[]) : []),
    [data.organization?.divisions]
  );

  const leadershipList = useMemo<AnyRecord[]>(
    () => (Array.isArray(data.organization?.leadership) ? (data.organization.leadership as AnyRecord[]) : []),
    [data.organization?.leadership]
  );

  const flattenedLeaders = useMemo(() => {
    const rows: Array<{ key: string; role: string; name: string; image?: string }> = [];
    leadershipList.forEach((item, i) => {
      const role =
        language === 'ar' && item.titleAr
          ? item.titleAr
          : language === 'en' && item.titleEn
            ? item.titleEn
            : (item.titleKey && (t as AnyRecord)[item.titleKey]) || item.title || 'PENGURUS';
      if (Array.isArray(item.members) && item.members.length > 0) {
        item.members.forEach((m: AnyRecord, j: number) => {
          rows.push({
            key: `lead-${i}-${j}`,
            role,
            name: language === 'ar' && m.nameAr ? m.nameAr : m.name || '',
            image: m.image,
          });
        });
      } else if (item.name) {
        rows.push({
          key: `lead-${i}`,
          role,
          name: language === 'ar' && item.nameAr ? item.nameAr : item.name,
          image: item.image,
        });
      }
    });
    return rows;
  }, [leadershipList, language, t]);

  const galleryCategories = useMemo<AnyRecord[]>(
    () => (Array.isArray(data.gallery) ? (data.gallery as AnyRecord[]) : []),
    [data.gallery]
  );

  const totalPhotos = useMemo(
    () => galleryCategories.reduce((sum, cat) => sum + (Array.isArray(cat.ids) ? cat.ids.length : 0), 0),
    [galleryCategories]
  );

  const galleryFilterTabs = useMemo(() => {
    return [...galleryCategories]
      .filter((c) => Array.isArray(c.ids) && c.ids.length > 0)
      .sort((a, b) => (b.ids?.length || 0) - (a.ids?.length || 0))
      .slice(0, 5);
  }, [galleryCategories]);

  const featuredPhotos = useMemo(() => {
    let raw: string[] = [];
    if (activeGalleryCat === 'all') {
      const picks: string[] = [];
      galleryCategories.forEach((cat) => {
        if (Array.isArray(cat.ids)) {
          picks.push(...cat.ids.slice(0, 2));
        }
      });
      raw = picks;
    } else {
      const found = galleryCategories.find((c) => c.id === activeGalleryCat);
      raw = Array.isArray(found?.ids) ? found.ids : [];
    }
    return Array.from(new Set(raw.filter(Boolean))).slice(0, 12);
  }, [activeGalleryCat, galleryCategories]);

  const activePeriod = periodsList[activeYearIndex] || periodsList[0] || null;
  const isDark = mounted && (theme === 'system' ? resolvedTheme : theme) === 'dark';

  const formatNum = (val: string | number) =>
    language === 'ar' ? toArabicNumerals(String(val)) : String(val);

  const cycleLanguage = () => {
    const order: Array<'id' | 'en' | 'ar'> = ['id', 'en', 'ar'];
    const idx = order.indexOf(language);
    setLanguage(order[(idx + 1) % order.length]);
  };

  const reveal = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
      };

  const navItems = [
    { href: '#v2-vision', label: language === 'en' ? 'Vision' : language === 'ar' ? 'الرؤية' : 'Visi & Misi' },
    { href: '#v2-history', label: t.history || 'Sejarah' },
    { href: '#v2-organization', label: t.organization || 'Organisasi' },
    { href: '#v2-gallery', label: t.archive || 'Galeri' },
    { href: '#v2-features', label: t.features || 'Fitur' },
  ];

  const getCategoryLabel = (cat: AnyRecord) => {
    if (language === 'en' && cat.customNameEn) return cat.customNameEn;
    if (language === 'ar' && cat.customNameAr) return cat.customNameAr;
    const key = `cat${cat.id.charAt(0).toUpperCase() + cat.id.slice(1)}`;
    return (t as AnyRecord)[key] || cat.name || cat.id;
  };

  const heroTitle =
    language === 'en' ? (
      <>
        Student leadership that{' '}
        <span className="v2-serif">nurtures, guards, and serves.</span>
      </>
    ) : language === 'ar' ? (
      <>
        قيادة طلابية{' '}
        <span className="v2-serif v2-arabic">تربّي، وتحفظ، وتخدم.</span>
      </>
    ) : (
      <>
        Organisasi santri yang{' '}
        <span className="v2-serif">membina, menjaga, dan mengabdi.</span>
      </>
    );

  const heroLead =
    language === 'en'
      ? "Official home and digital archive of OSMIS — Ma'had Imam Syafi'i Brebes, grounded in the Qur'an and Sunnah across generations."
      : language === 'ar'
        ? 'المنصة الرسمية والأرشيف الرقمي لمنظمة طلاب معهد الإمام الشافعي ببريبس، القائمة على القرآن والسنة عبر الأجيال.'
        : "Portal resmi dan arsip digital OSMIS — Organisasi Ma'had Imam Syafi'i Brebes yang berlandaskan Al-Qur'an dan As-Sunnah dari generasi ke generasi.";

  const featureItems = [
    {
      id: 'recap',
      title: t.recapTitle || 'OSMIS Rekap',
      desc: t.recapDesc || 'Kilas balik momen-momen terbaik para santri.',
      tag: 'VIDEO',
      cta: t.watchRecap || 'Tonton Rekap',
      href: '/recap',
      icon: Film,
      wide: true,
    },
    {
      id: 'smisframe',
      title: t.smisFrameTitle || 'SMISFrame',
      desc: t.smisFrameDesc || 'Sematkan dukunganmu dalam bingkai elegan OSMIS.',
      tag: 'PHOTOBOOTH',
      cta: t.tryFrame || 'Coba Frame',
      href: '/smisframe',
      icon: Camera,
      wide: true,
    },
    {
      id: 'mbti',
      title: t.mbtiTitle || 'Tes Kepribadian MBTI',
      desc: t.mbtiDesc || 'Kenali potensi diri dan peran terbaik dalam kehidupan ma’had.',
      tag: '16 TIPE',
      cta: t.openFeature || 'Buka Tes',
      href: '/mbti',
      icon: Sparkles,
      wide: false,
    },
    {
      id: 'games',
      title: 'OSMIS Games',
      desc:
        language === 'en'
          ? 'A curated collection of lightweight mini games for students.'
          : language === 'ar'
            ? 'مجموعة ألعاب مصغّرة تفاعلية لطلاب المعهد.'
            : 'Kumpulan 3 mini game interaktif santri yang ringan dimainkan di browser.',
      tag: '3 MINI GAMES',
      cta: language === 'en' ? 'Choose Game' : language === 'ar' ? 'اختر لعبة' : 'Pilih Game',
      onClick: () => setIsGamesOpen(true),
      icon: Gamepad2,
      wide: false,
    },
    {
      id: 'linguista',
      title: 'Linguista',
      desc:
        language === 'en'
          ? 'Practice Arabic, English, and Indonesian vocabulary interactively.'
          : language === 'ar'
            ? 'تعلّم مفردات العربية والإنجليزية والإندونيسية بأسلوب تفاعلي.'
            : 'Latihan kosakata Arab, Inggris, dan Indonesia secara interaktif.',
      tag: 'AR · EN · ID',
      cta: language === 'en' ? 'Start Learning' : language === 'ar' ? 'ابدأ التعلم' : 'Mulai Belajar',
      href: '/learn',
      icon: Languages,
      wide: false,
    },
  ];

  const socialIg = data.socialMedia?.instagram || 'harmatra_id';
  const socialTt = data.socialMedia?.tiktok || 'osmis_official';

  return (
    <>
      <header className={`v2-header ${scrolled ? 'v2-header-scrolled' : ''}`}>
        <div className="v2-container v2-header-inner">
          <a href="#top" className="v2-brand">
            <img src="/logo_utama.png" alt="Logo OSMIS" />
            <span className="v2-brand-name">OSMIS</span>
            <span className="v2-brand-tag">V2</span>
          </a>

          <nav className="v2-nav" aria-label="Navigasi utama">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} className="v2-nav-link">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="v2-header-actions">
            <button
              type="button"
              onClick={cycleLanguage}
              className="v2-control-btn"
              aria-label="Ganti bahasa"
              title="Ganti bahasa"
            >
              <Globe size={13} />
              <span>{language.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="v2-control-btn"
              aria-label="Ganti tema"
              title="Ganti tema"
            >
              {isDark ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="v2-control-btn v2-menu-btn"
              aria-label="Menu navigasi"
            >
              {mobileMenuOpen ? <X size={15} /> : <Menu size={15} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="v2-mobile-drawer"
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="v2-mobile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        <section className="v2-hero">
          <div className="v2-container">
            <motion.div
              className="v2-hero-top"
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="v2-hero-meta">
                <span className="v2-eyebrow-dot" />
                <span>
                  {t.est || 'EST.'} {formatNum('2017')} · {data.organization?.period || '2026/2027'}
                </span>
              </div>

              <h1 className="v2-hero-title">{heroTitle}</h1>

              <p className="v2-hero-desc">{heroLead}</p>

              <div className="v2-hero-actions">
                <a href="#v2-organization" className="v2-btn-primary">
                  <span>{t.organization || 'Struktur Organisasi'}</span>
                  <ArrowRight size={16} />
                </a>
                <Link href="/gallery" className="v2-btn-secondary">
                  <span>{t.exploreGallery || 'Jelajahi Galeri'}</span>
                </Link>
              </div>
            </motion.div>

            <motion.div
              className="v2-hero-frame"
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 20 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="v2-hero-frame-bar">
                <span>MA&apos;HAD IMAM SYAFI&apos;I BREBES</span>
                <span>
                  {formatNum('01')} — {data.organization?.period || '2026/2027'}
                </span>
              </div>
              <div className="v2-hero-media">
                <img
                  src="/images/periode_2026_2027_new_card.jpg"
                  alt="Kepengurusan OSMIS Periode 2026–2027"
                />
              </div>
              <div className="v2-stats-strip">
                <div className="v2-stat-cell">
                  <span className="v2-stat-value">{formatNum(periodsList.length || 10)}</span>
                  <span className="v2-stat-label">
                    {language === 'en' ? 'Generations Archived' : language === 'ar' ? 'أجيال موثقة' : 'Periode Tercatat'}
                  </span>
                </div>
                <div className="v2-stat-cell">
                  <span className="v2-stat-value">{formatNum(divisionsList.length || 6)}</span>
                  <span className="v2-stat-label">
                    {language === 'en' ? 'Active Divisions' : language === 'ar' ? 'أقسام فعّالة' : 'Bidang Aktif'}
                  </span>
                </div>
                <div className="v2-stat-cell">
                  <span className="v2-stat-value">
                    {formatNum(totalPhotos.toLocaleString('id-ID'))}+
                  </span>
                  <span className="v2-stat-label">
                    {language === 'en' ? 'Archived Photographs' : language === 'ar' ? 'صورة مؤرشفة' : 'Arsip Foto'}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="v2-vision" className="v2-section">
          <div className="v2-container">
            <motion.div className="v2-vision-grid" {...reveal}>
              <div>
                <div className="v2-eyebrow" style={{ marginBottom: '1rem' }}>
                  <span className="v2-eyebrow-dot" />
                  <span>{t.visiLabel || 'VISI'}</span>
                </div>
                <p className="v2-vision-quote">&ldquo;{t.visiText}&rdquo;</p>
              </div>

              <div>
                <div className="v2-eyebrow" style={{ marginBottom: '1rem' }}>
                  <span>{t.misiLabel || 'MISI'}</span>
                </div>
                <div className="v2-mission-list">
                  {(Array.isArray(t.misiItems) ? t.misiItems : []).map((item: string, idx: number) => (
                    <div key={idx} className="v2-mission-item">
                      <span className="v2-mission-num">
                        {formatNum(String(idx + 1).padStart(2, '0'))}
                      </span>
                      <p className="v2-mission-text">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            <motion.div className="v2-pillars" {...reveal}>
              {(Array.isArray(t.mottoWords) ? t.mottoWords : []).map(
                (motto: { word: string; desc: string }, idx: number) => (
                  <div key={motto.word} className="v2-pillar">
                    <span className="v2-pillar-index">
                      {formatNum(String(idx + 1).padStart(2, '0'))}
                    </span>
                    <h3 className="v2-pillar-title">{motto.word}</h3>
                    <p className="v2-pillar-desc">{motto.desc}</p>
                  </div>
                )
              )}
            </motion.div>
          </div>
        </section>

        <section id="v2-history" className="v2-section">
          <div className="v2-container">
            <motion.div className="v2-section-header" {...reveal}>
              <div className="v2-eyebrow">
                <span className="v2-eyebrow-dot" />
                <span>{t.historyJourney || 'PERJALANAN OSMIS'}</span>
              </div>
              <h2 className="v2-section-title">
                {language === 'en' ? (
                  <>
                    A decade of leadership,{' '}
                    <span className="v2-serif">chapter by chapter.</span>
                  </>
                ) : language === 'ar' ? (
                  <>
                    مسيرة الأجيال،{' '}
                    <span className="v2-serif v2-arabic">فصلًا بعد فصل.</span>
                  </>
                ) : (
                  <>
                    Perjalanan kepengurusan{' '}
                    <span className="v2-serif">dari generasi ke generasi.</span>
                  </>
                )}
              </h2>
              <p className="v2-section-lead">{t.archiveSubtitle}</p>
            </motion.div>

            <div className="v2-year-tabs" role="tablist" aria-label="Pilih periode">
              {periodsList.map((period, idx) => (
                <button
                  key={period.year || idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeYearIndex}
                  className={`v2-tab ${idx === activeYearIndex ? 'v2-tab-active' : ''}`}
                  onClick={() => setActiveYearIndex(idx)}
                >
                  {formatNum(period.year)}
                </button>
              ))}
            </div>

            {activePeriod && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePeriod.year}
                  initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                  animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="v2-chapter-card"
                >
                  <div className="v2-chapter-left">
                    <div>
                      <div className="v2-eyebrow" style={{ marginBottom: '0.75rem' }}>
                        <span>
                          {t.galleryNo || 'PERIODE'} {formatNum(String(activeYearIndex + 1).padStart(2, '0'))}
                        </span>
                      </div>
                      <div className="v2-chapter-year">{formatNum(activePeriod.year)}</div>
                    </div>

                    <div>
                      <div className="v2-role-label">{t.leaderTitle || 'KETUA'}</div>
                      <div className="v2-chapter-leader">
                        {language === 'ar' && activePeriod.leaderAr
                          ? activePeriod.leaderAr
                          : activePeriod.leader || '—'}
                      </div>
                      {activePeriod.description && (
                        <p className="v2-mission-text" style={{ marginTop: '0.75rem', fontSize: '0.9rem' }}>
                          {activePeriod.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="v2-chapter-right">
                    {Array.isArray(activePeriod.structure) && activePeriod.structure.length > 0 ? (
                      activePeriod.structure.map((row: AnyRecord, rIdx: number) => (
                        <div key={rIdx} className="v2-role-row">
                          <div className="v2-role-label">
                            {language === 'ar' && row.roleAr ? row.roleAr : row.role}
                          </div>
                          <div className="v2-role-members">
                            {Array.isArray(row.members) ? row.members.join(' · ') : row.member || '—'}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="v2-mission-text">{t.comingSoon || 'Data struktur segera dilengkapi.'}</p>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </section>

        <section id="v2-organization" className="v2-section">
          <div className="v2-container">
            <motion.div className="v2-section-header" {...reveal}>
              <div className="v2-eyebrow">
                <span className="v2-eyebrow-dot" />
                <span>
                  {t.theCurrentGeneration || 'OSMIS SAAT INI'} · {data.organization?.period || '2026/2027'}
                </span>
              </div>
              <h2 className="v2-section-title">
                {language === 'en' ? (
                  <>
                    Board &amp;{' '}
                    <span className="v2-serif">six working divisions.</span>
                  </>
                ) : language === 'ar' ? (
                  <>
                    الهيكل الإداري{' '}
                    <span className="v2-serif v2-arabic">والأقسام الستة.</span>
                  </>
                ) : (
                  <>
                    Pengurus inti &amp;{' '}
                    <span className="v2-serif">enam bidang penggerak.</span>
                  </>
                )}
              </h2>
              <p className="v2-section-lead">{t.orgSubtitle}</p>
            </motion.div>

            {flattenedLeaders.length > 0 && (
              <motion.div className="v2-leaders-grid" {...reveal}>
                {flattenedLeaders.map((person) => (
                  <div key={person.key} className="v2-leader-card">
                    <LeaderPortrait name={person.name} image={person.image} />
                    <div className="v2-leader-body">
                      <span className="v2-leader-role">{person.role}</span>
                      <span className="v2-leader-name">{person.name}</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            <motion.div className="v2-divisions-list" {...reveal}>
              {divisionsList.map((div, idx) => {
                const divId = String(div.id || idx);
                const isOpen = openDivisionId === divId;
                const heads: AnyRecord[] = Array.isArray(div.heads) ? div.heads : [];
                const members: AnyRecord[] = Array.isArray(div.members) ? div.members : [];
                const programs: AnyRecord[] =
                  language === 'en' && Array.isArray(div.programsEn)
                    ? div.programsEn
                    : language === 'ar' && Array.isArray(div.programsAr)
                      ? div.programsAr
                      : Array.isArray(div.programs)
                        ? div.programs
                        : [];
                const totalPeople = heads.length + members.length;

                return (
                  <div key={divId} className="v2-division-item">
                    <button
                      type="button"
                      className="v2-division-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenDivisionId(isOpen ? null : divId)}
                    >
                      <div className="v2-division-title-wrap">
                        <span className="v2-division-idx">
                          {formatNum(String(idx + 1).padStart(2, '0'))}
                        </span>
                        <span className="v2-division-name">
                          {language === 'ar' && div.nameAr
                            ? div.nameAr
                            : language === 'en' && div.nameEn
                              ? div.nameEn
                              : div.name}
                        </span>
                      </div>
                      <div className="v2-division-meta">
                        <span>
                          {formatNum(totalPeople)} {t.members || 'ANGGOTA'}
                        </span>
                        <ChevronDown
                          size={16}
                          style={{
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease',
                          }}
                        />
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                          animate={prefersReducedMotion ? undefined : { opacity: 1, height: 'auto' }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div className="v2-division-panel">
                            <div className="v2-division-grid">
                              <div>
                                <div className="v2-role-label" style={{ marginBottom: '0.4rem' }}>
                                  {language === 'en' ? 'Heads & Members' : language === 'ar' ? 'الرؤساء والأعضاء' : 'Ketua & Anggota'}
                                </div>
                                <div className="v2-chip-list">
                                  {heads.map((h, hIdx) => (
                                    <span key={`h-${hIdx}`} className="v2-chip v2-chip-head">
                                      {language === 'ar' && h.nameAr ? h.nameAr : h.name}
                                    </span>
                                  ))}
                                  {members.map((m, mIdx) => (
                                    <span key={`m-${mIdx}`} className="v2-chip">
                                      {language === 'ar' && m.nameAr ? m.nameAr : m.name}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <div className="v2-role-label" style={{ marginBottom: '0.4rem' }}>
                                  {language === 'en' ? 'Work Programs' : language === 'ar' ? 'برامج العمل' : 'Program Kerja Utama'}
                                </div>
                                {programs.length > 0 ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                                    {programs.slice(0, 2).map((group, gIdx) => (
                                      <div key={gIdx}>
                                        {group.category && (
                                          <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                                            {group.category}
                                          </div>
                                        )}
                                        <ul style={{ listStyle: 'disc', paddingInlineStart: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
                                          {(Array.isArray(group.items) ? group.items : [])
                                            .slice(0, 3)
                                            .map((line: string, lIdx: number) => (
                                              <li
                                                key={lIdx}
                                                style={{
                                                  fontSize: '0.87rem',
                                                  lineHeight: 1.55,
                                                  color: 'var(--v2-ink-muted)',
                                                }}
                                              >
                                                {line}
                                              </li>
                                            ))}
                                        </ul>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p style={{ fontSize: '0.88rem', color: 'var(--v2-ink-muted)' }}>
                                    {div.description || t.comingSoon}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </section>

        <section id="v2-gallery" className="v2-section">
          <div className="v2-container">
            <motion.div
              className="v2-section-header"
              style={{ maxWidth: 'none', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end' }}
              {...reveal}
            >
              <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <div className="v2-eyebrow">
                  <span className="v2-eyebrow-dot" />
                  <span>{t.archiveSection || 'GALERI'}</span>
                </div>
                <h2 className="v2-section-title">
                  {t.archiveQuote || 'Setiap generasi meninggalkan jejak.'}
                </h2>
              </div>
              <Link href="/gallery" className="v2-text-link">
                <span>
                  {t.exploreGallery || 'Jelajahi Semua Galeri'} ({formatNum(totalPhotos.toLocaleString('id-ID'))})
                </span>
                <ArrowUpRight size={16} />
              </Link>
            </motion.div>

            <div className="v2-year-tabs">
              <button
                type="button"
                className={`v2-tab ${activeGalleryCat === 'all' ? 'v2-tab-active' : ''}`}
                onClick={() => setActiveGalleryCat('all')}
              >
                {t.all || 'SEMUA'}
              </button>
              {galleryFilterTabs.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`v2-tab ${activeGalleryCat === cat.id ? 'v2-tab-active' : ''}`}
                  onClick={() => setActiveGalleryCat(cat.id)}
                >
                  {getCategoryLabel(cat)}
                </button>
              ))}
            </div>

            <div className="v2-gallery-grid">
              {featuredPhotos.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="v2-photo-card"
                  onClick={() => setLightboxId(id)}
                  aria-label="Lihat foto"
                >
                  <img
                    src={getImageUrl(id, 's800')}
                    alt="Dokumentasi OSMIS"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="v2-features" className="v2-section">
          <div className="v2-container">
            <motion.div className="v2-section-header" {...reveal}>
              <div className="v2-eyebrow">
                <span className="v2-eyebrow-dot" />
                <span>{t.features || 'FITUR'}</span>
              </div>
              <h2 className="v2-section-title">
                {t.featuresTitle || 'Ruang Kreativitas & Fitur'}
              </h2>
              <p className="v2-section-lead">{t.featuresSubtitle}</p>
            </motion.div>

            <motion.div className="v2-bento" {...reveal}>
              {featureItems.map((item) => {
                const Icon = item.icon;
                const inner = (
                  <>
                    <div>
                      <div className="v2-bento-top" style={{ marginBottom: '1.25rem' }}>
                        <span className="v2-bento-icon">
                          <Icon size={18} strokeWidth={1.85} />
                        </span>
                        <span className="v2-bento-tag">{item.tag}</span>
                      </div>
                      <h3 className="v2-bento-title">{item.title}</h3>
                      <p className="v2-bento-desc">{item.desc}</p>
                    </div>
                    <div className="v2-bento-cta">
                      <span>{item.cta}</span>
                      <ArrowUpRight size={15} />
                    </div>
                  </>
                );

                if (item.onClick) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className={`v2-bento-card ${item.wide ? 'v2-bento-wide' : ''}`}
                    >
                      {inner}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href || '/'}
                    className={`v2-bento-card ${item.wide ? 'v2-bento-wide' : ''}`}
                  >
                    {inner}
                  </Link>
                );
              })}
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="v2-footer">
        <div className="v2-container">
          <div className="v2-footer-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '380px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <img
                  src="/logo_utama.png"
                  alt="Logo OSMIS"
                  style={{ width: 32, height: 32, objectFit: 'contain' }}
                />
                <span style={{ fontSize: '1.05rem', fontWeight: 600 }}>OSMIS</span>
              </div>
              <p style={{ fontSize: '0.92rem', lineHeight: 1.65, color: 'var(--v2-dark-band-muted)' }}>
                {t.orgNameLong || "Organisasi Ma'had Imam Syafi'i"} — {t.heroSubtitle || 'Membina, Menjaga, Mengabdi.'}
              </p>
            </div>

            <div>
              <div className="v2-footer-heading">
                {language === 'en' ? 'Sections' : language === 'ar' ? 'الأقسام' : 'Navigasi'}
              </div>
              {navItems.map((item) => (
                <a key={item.href} href={item.href} className="v2-footer-link">
                  {item.label}
                </a>
              ))}
            </div>

            <div>
              <div className="v2-footer-heading">{t.socialMedia || 'Media Sosial'}</div>
              <a
                href={`https://instagram.com/${socialIg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-footer-link"
              >
                Instagram (@{socialIg})
              </a>
              <a
                href={`https://tiktok.com/@${socialTt}`}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-footer-link"
              >
                TikTok (@{socialTt})
              </a>
              <Link href="/gallery" className="v2-footer-link">
                {t.exploreGallery || 'Arsip Galeri Lengkap'}
              </Link>
              <Link href="/tiktok" className="v2-footer-link">
                Video &amp; TikTok Hub
              </Link>
            </div>
          </div>

          <div className="v2-footer-bottom">
            <span>© {formatNum('2026')} OSMIS — MA&apos;HAD IMAM SYAFI&apos;I BREBES</span>
            <span>PREVIEW EDITORIAL V2</span>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {isGamesOpen && (
          <motion.div
            className="v2-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsGamesOpen(false)}
          >
            <motion.div
              className="v2-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="v2-games-title"
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div>
                  <div className="v2-eyebrow" style={{ marginBottom: '0.25rem' }}>
                    <span>ARCADE</span>
                  </div>
                  <h3 id="v2-games-title" style={{ fontSize: '1.25rem', fontWeight: 600 }}>
                    OSMIS Games
                  </h3>
                </div>
                <button
                  type="button"
                  className="v2-modal-close"
                  onClick={() => setIsGamesOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {GAMES.map((game) => (
                  <a key={game.href} href={game.href} className="v2-game-row">
                    <div>
                      <div className="v2-role-label" style={{ marginBottom: '0.2rem' }}>
                        {game.tag}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.98rem' }}>{game.title}</div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--v2-ink-muted)', marginTop: '0.15rem' }}>
                        {game.subtitle}
                      </div>
                    </div>
                    <ArrowUpRight size={17} style={{ flexShrink: 0, color: 'var(--v2-accent)' }} />
                  </a>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {lightboxId && (
          <motion.div
            className="v2-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxId(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxId(null)}
              aria-label="Tutup foto"
              style={{
                position: 'fixed',
                top: 20,
                right: 20,
                width: 40,
                height: 40,
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(20,20,19,0.75)',
                color: '#faf9f5',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
            <img
              src={getHighResImageUrl(lightboxId)}
              alt="Dokumentasi OSMIS"
              className="v2-lightbox-img"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
