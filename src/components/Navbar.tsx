"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useTheme } from 'next-themes';
import { usePathname, useRouter } from 'next/navigation';
import { useLanguage } from './LanguageProvider';
import Link from 'next/link';
import { Sun, Moon, Globe } from 'lucide-react';
import LiveClock from './LiveClock';
import { LiquidNavbar, NimbusIcons, type LiquidNavItem } from './ui/liquid-glass-navbar';
import { useLenis } from './SmoothScrollProvider';
import { V5_PAGES, type V5PageChangeDetail } from '../lib/v5-config';
import styles from './Navbar.module.css';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeNavIdx, setActiveNavIdx] = useState(0);
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const { lenis } = useLenis();

  useEffect(() => {
    setMounted(true);
    const sectionIds = ['history', 'organization', 'divisions', 'gallery', 'features'];
    let ticking = false;
    let cachedOffsets: number[] = [];
    let lastMeasureTime = 0;

    const measureOffsets = () => {
      lastMeasureTime = performance.now();
      cachedOffsets = sectionIds.map((id) => {
        const el = document.getElementById(id);
        return el ? el.offsetTop : Infinity;
      });
    };

    const updateOnScroll = () => {
      ticking = false;
      const y = window.scrollY;
      const isScrolledNow = y > 50;
      setScrolled((prev) => (prev === isScrolledNow ? prev : isScrolledNow));

      const now = performance.now();
      if (cachedOffsets.length === 0 || now - lastMeasureTime > 2000) {
        measureOffsets();
      }

      // Update active section indicator based on cached scroll positions
      const scrollPos = y + 240;
      for (let i = cachedOffsets.length - 1; i >= 0; i--) {
        if (cachedOffsets[i] <= scrollPos) {
          setActiveNavIdx((prev) => (prev === i ? prev : i));
          break;
        }
      }
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateOnScroll);
      }
    };
    const handleResize = () => {
      cachedOffsets = [];
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    
    // Visit Tracking Simulator
    const lastVisit = sessionStorage.getItem('session_visited');
    if (!lastVisit) {
      sessionStorage.setItem('session_visited', 'true');
      const currentVisits = parseInt(localStorage.getItem('osmis_visits') || '0', 10);
      localStorage.setItem('osmis_visits', (currentVisits + 1).toString());
    }

    const handleV5PageChange = (e: Event) => {
      const detail = (e as CustomEvent<V5PageChangeDetail>).detail;
      if (!detail) return;
      const def = V5_PAGES[detail.index];
      if (typeof def?.navIndex === 'number') {
        setActiveNavIdx((prev) => (prev === def.navIndex ? prev : def.navIndex!));
      }
      setScrolled((prev) => {
        const nextScrolled = detail.index > 0;
        return prev === nextScrolled ? prev : nextScrolled;
      });
    };

    window.addEventListener('v5:pagechange', handleV5PageChange);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('v5:pagechange', handleV5PageChange);
    };
  }, []);

  const navLinks = useMemo(() => [
    { name: t.history, href: '/#history', id: 'history', icon: NimbusIcons.globe, fx: 'spin' as const },
    { name: t.organization, href: '/#organization', id: 'organization', icon: NimbusIcons.user, fx: 'glow' as const },
    { name: t.divisions, href: '/#divisions', id: 'divisions', icon: NimbusIcons.home, fx: 'pop' as const },
    { name: t.archive, href: '/#gallery', id: 'gallery', icon: NimbusIcons.drop, fx: 'drop' as const },
    { name: t.features, href: '/#features', id: 'features', icon: NimbusIcons.plane, fx: 'wave' as const }
  ], [t.history, t.organization, t.divisions, t.archive, t.features]);

  const liquidItems: LiquidNavItem[] = useMemo(() => navLinks.map((link) => ({
    label: link.name.toUpperCase(),
    href: link.href,
    icon: link.icon,
    fx: link.fx,
  })), [navLinks]);

  const handleLiquidSelect = (index: number, item: LiquidNavItem) => {
    setActiveNavIdx(index);
    const targetSection = navLinks[index]?.id;
    if (pathname === '/' && targetSection) {
      if (window.__v5GoTo) {
        window.__v5GoTo(targetSection);
        return;
      }
      const el = document.getElementById(targetSection);
      if (el) {
        if (lenis) {
          lenis.scrollTo(el, { duration: 1.15 });
        } else {
          el.scrollIntoView({ behavior: 'smooth' });
        }
        return;
      }
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  const handleLanguageChange = () => {
    const langs: ('id' | 'en' | 'ar')[] = ['id', 'en', 'ar'];
    const nextIndex = (langs.indexOf(language) + 1) % langs.length;
    setLanguage(langs[nextIndex]);
  };

  const handleMatraTrigger = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('osmis:toggle-matra-ai'));
    }
  };

  if (pathname === '/gallery' || pathname?.startsWith('/backroom') || pathname?.startsWith('/v2')) {
    return null;
  }

  const currentTheme = mounted ? (theme === 'system' ? resolvedTheme : theme) : 'light';
  const liquidTone = currentTheme === 'dark' ? 'dark' : 'light';

  return (
    <nav className={`${styles.navbar} ${scrolled ? styles.scrolled : ''}`}>
      <div className={styles.container}>
        <div className={styles.logo}>
          <Link href="/">
            <img
              src="/logo_utama.png"
              alt="OSMIS Logo"
              width={32}
              height={34}
              fetchPriority="high"
              decoding="async"
              style={{ verticalAlign: 'middle', marginRight: '10px', objectFit: 'contain' }}
            />
            <span>OSMIS</span>
          </Link>
        </div>
        
        <div className={styles.centerNav}>
          <LiveClock />
        </div>
        
        <div className={styles.desktopNav}>
          <div className={styles.liquidNavWrap}>
            <LiquidNavbar
              items={liquidItems}
              active={activeNavIdx}
              onChange={handleLiquidSelect}
              tone={liquidTone}
              sound={true}
            />
          </div>
          
          <div className={styles.actions}>
            <button onClick={handleLanguageChange} className={styles.iconBtn} aria-label="Change Language" title="Ganti Bahasa (ID / EN / AR)">
              <Globe size={15} style={{ marginRight: 5, opacity: 0.8 }} />
              <span className="mono-font">{t.langName}</span>
            </button>
            <button 
              onClick={() => {
                const current = theme === 'system' ? resolvedTheme : theme;
                setTheme(current === 'dark' ? 'light' : 'dark');
              }} 
              className={styles.iconBtn}
              aria-label="Toggle Theme"
              title="Ubah Tema Terang / Gelap"
            >
              {mounted && (currentTheme === 'dark' ? <Moon size={16} /> : <Sun size={16} />)}
            </button>
            <button
              type="button"
              onClick={handleMatraTrigger}
              className={styles.matraTriggerBtn}
              aria-label="Matra AI — AI Assistant"
              title="Matra AI — AI Assistant"
              data-tooltip="Matra AI — AI Assistant"
            >
              <img
                src="/matra_logo.jpg"
                alt="Matra AI"
                width={26}
                height={26}
                decoding="async"
                className={styles.matraNavLogo}
                draggable={false}
              />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
