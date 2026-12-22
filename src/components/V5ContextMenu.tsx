"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  History,
  Users,
  Layers,
  Images,
  Sparkles,
  Target,
  Sun,
  Moon,
  Globe,
  Share2,
  ArrowUp,
  Check,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

interface V5ContextMenuProps {
  isHome: boolean;
}

interface MenuState {
  open: boolean;
  x: number;
  y: number;
}

const MENU_WIDTH = 256;
const MENU_EST_HEIGHT = 368;
const EDGE_GAP = 12;

function isEditableElement(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName?.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    el.isContentEditable ||
    Boolean(el.closest('[contenteditable="true"]'))
  );
}

const COPY = {
  id: {
    ariaLabel: "Menu cepat OSMIS",
    tagline: "Organisasi Ma'had",
    quickJump: "NAVIGASI CEPAT",
    history: "Sejarah",
    organization: "Pengurus",
    divisions: "Divisi",
    gallery: "Galeri",
    vision: "Visi & Misi",
    openGallery: "Jelajahi Semua Galeri",
    features: "Fitur Interaktif",
    actions: "AKSI",
    darkMode: "Mode Gelap",
    lightMode: "Mode Terang",
    language: "Bahasa",
    share: "Bagikan Halaman",
    copied: "Tautan halaman disalin",
    backTop: "Kembali ke Atas",
  },
  en: {
    ariaLabel: "OSMIS quick menu",
    tagline: "Ma'had Organization",
    quickJump: "QUICK JUMP",
    history: "History",
    organization: "Board",
    divisions: "Divisions",
    gallery: "Gallery",
    vision: "Vision & Mission",
    openGallery: "Explore Full Gallery",
    features: "Interactive Features",
    actions: "ACTIONS",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    language: "Language",
    share: "Share Page",
    copied: "Page link copied",
    backTop: "Back to Top",
  },
  ar: {
    ariaLabel: "قائمة أوسميس السريعة",
    tagline: "منظمة المعهد",
    quickJump: "تنقل سريع",
    history: "المسيرة",
    organization: "الإدارة",
    divisions: "الأقسام",
    gallery: "المعرض",
    vision: "الرؤية والرسالة",
    openGallery: "تصفح المعرض الكامل",
    features: "الميزات التفاعلية",
    actions: "إجراءات",
    darkMode: "الوضع الداكن",
    lightMode: "الوضع الفاتح",
    language: "اللغة",
    share: "مشاركة الصفحة",
    copied: "تم نسخ رابط الصفحة",
    backTop: "العودة للأعلى",
  },
} as const;

const LANG_ORDER: Array<"id" | "en" | "ar"> = ["id", "en", "ar"];

export default function V5ContextMenu({ isHome }: V5ContextMenuProps) {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const [menu, setMenu] = useState<MenuState>({ open: false, x: 0, y: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const labels = COPY[language] || COPY.id;
  const isDark = resolvedTheme === "dark";

  const closeMenu = useCallback(() => {
    setMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2100);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Clamp coordinates cleanly inside the viewport
  const clampPosition = useCallback((clientX: number, clientY: number) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = menuRef.current?.offsetWidth || MENU_WIDTH;
    const h = menuRef.current?.offsetHeight || MENU_EST_HEIGHT;

    let x = clientX;
    let y = clientY;
    if (x === 0 && y === 0) {
      x = Math.round((vw - w) / 2);
      y = Math.round((vh - h) / 2);
    }

    const clampedX = Math.max(EDGE_GAP, Math.min(vw - w - EDGE_GAP, x));
    const clampedY = Math.max(EDGE_GAP, Math.min(vh - h - EDGE_GAP, y));
    return { x: clampedX, y: clampedY };
  }, []);

  // Re-clamp once the actual rendered height is known
  useEffect(() => {
    if (!menu.open || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const nextX = Math.max(EDGE_GAP, Math.min(vw - rect.width - EDGE_GAP, menu.x));
    const nextY = Math.max(EDGE_GAP, Math.min(vh - rect.height - EDGE_GAP, menu.y));
    if (Math.abs(nextX - menu.x) > 1 || Math.abs(nextY - menu.y) > 1) {
      setMenu((prev) => ({ ...prev, x: nextX, y: nextY }));
    }
  }, [menu.open, menu.x, menu.y]);

  useEffect(() => {
    if (!isHome || typeof window === "undefined") {
      closeMenu();
      return;
    }

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      e.stopPropagation();

      const pos = clampPosition(e.clientX, e.clientY);
      setMenu({ open: true, x: pos.x, y: pos.y });
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key?.toLowerCase() ?? "";
      const mod = e.ctrlKey || e.metaKey;

      // Close custom menu on Escape
      if (key === "escape") {
        closeMenu();
        return;
      }

      // Block common DevTools / Inspect / View Source / Save shortcuts on the home page
      const isInspectShortcut =
        e.key === "F12" ||
        e.keyCode === 123 ||
        (mod && e.shiftKey && (key === "i" || key === "j" || key === "c" || key === "k" || key === "e")) ||
        (mod && e.altKey && (key === "i" || key === "j" || key === "c" || key === "u")) ||
        (mod && (key === "u" || key === "s"));

      if (isInspectShortcut) {
        e.preventDefault();
        e.stopPropagation();
        closeMenu();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };

    const onDismiss = () => closeMenu();
    const prevWindowContextMenu = window.oncontextmenu;
    window.oncontextmenu = handleContextMenu;

    window.addEventListener("contextmenu", handleContextMenu, true);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("wheel", onDismiss, { passive: true });
    window.addEventListener("resize", onDismiss, { passive: true });
    window.addEventListener("blur", onDismiss);
    window.addEventListener("v5:pagechange", onDismiss);

    return () => {
      window.oncontextmenu = prevWindowContextMenu;
      window.removeEventListener("contextmenu", handleContextMenu, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("wheel", onDismiss);
      window.removeEventListener("resize", onDismiss);
      window.removeEventListener("blur", onDismiss);
      window.removeEventListener("v5:pagechange", onDismiss);
    };
  }, [isHome, clampPosition, closeMenu]);

  const jumpTo = (id: string) => {
    closeMenu();
    if (typeof window !== "undefined" && window.__v5GoTo) {
      window.__v5GoTo(id);
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleToggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
    closeMenu();
  };

  const handleCycleLanguage = () => {
    const idx = LANG_ORDER.indexOf(language);
    const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
    setLanguage(next);
    closeMenu();
  };

  const handleShare = async () => {
    closeMenu();
    const url = window.location.href;
    const shareTitle = "OSMIS — Organisasi Ma'had Imam Syafi'i";

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareTitle, url });
        return;
      } catch {
        // User canceled share dialog or share unavailable — fall through cleanly
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast(labels.copied);
        return;
      }
    } catch {}

    try {
      const temp = document.createElement("textarea");
      temp.value = url;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
      showToast(labels.copied);
    } catch {}
  };

  const handleOpenGallery = () => {
    closeMenu();
    router.push("/gallery");
  };

  if (!isHome) return null;

  return (
    <>
      {menu.open && (
        <div
          ref={menuRef}
          className="v5-ctx-menu"
          role="menu"
          aria-label={labels.ariaLabel}
          style={{ left: `${menu.x}px`, top: `${menu.y}px` }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div className="v5-ctx-header">
            <div className="v5-ctx-brand">
              <img
                src="/logo_utama.png"
                alt=""
                aria-hidden="true"
                className="v5-ctx-logo"
                draggable={false}
              />
              <div>
                <div className="v5-ctx-title">OSMIS</div>
                <div className="v5-ctx-sub">{labels.tagline}</div>
              </div>
            </div>
            <span className="v5-ctx-badge">26—27</span>
          </div>

          <div className="v5-ctx-section-label">{labels.quickJump}</div>
          <div className="v5-ctx-grid">
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-tile"
              onClick={() => jumpTo("history")}
            >
              <History size={14} strokeWidth={2} aria-hidden="true" />
              <span>{labels.history}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-tile"
              onClick={() => jumpTo("organization")}
            >
              <Users size={14} strokeWidth={2} aria-hidden="true" />
              <span>{labels.organization}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-tile"
              onClick={() => jumpTo("divisions")}
            >
              <Layers size={14} strokeWidth={2} aria-hidden="true" />
              <span>{labels.divisions}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-tile"
              onClick={() => jumpTo("gallery")}
            >
              <Images size={14} strokeWidth={2} aria-hidden="true" />
              <span>{labels.gallery}</span>
            </button>
          </div>

          <div className="v5-ctx-list">
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-item"
              onClick={() => jumpTo("introduction")}
            >
              <Target size={15} strokeWidth={2} aria-hidden="true" />
              <span>{labels.vision}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-item"
              onClick={() => jumpTo("features")}
            >
              <Sparkles size={15} strokeWidth={2} aria-hidden="true" />
              <span>{labels.features}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-item"
              onClick={handleOpenGallery}
            >
              <ExternalLink size={15} strokeWidth={2} aria-hidden="true" />
              <span>{labels.openGallery}</span>
            </button>
          </div>

          <div className="v5-ctx-divider" role="separator" />
          <div className="v5-ctx-section-label">{labels.actions}</div>

          <div className="v5-ctx-list">
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-item"
              onClick={handleToggleTheme}
            >
              {isDark ? (
                <Sun size={15} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Moon size={15} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{isDark ? labels.lightMode : labels.darkMode}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-item"
              onClick={handleCycleLanguage}
            >
              <Globe size={15} strokeWidth={2} aria-hidden="true" />
              <span>{labels.language}</span>
              <span className="v5-ctx-chip">{language.toUpperCase()}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-item"
              onClick={handleShare}
            >
              <Share2 size={15} strokeWidth={2} aria-hidden="true" />
              <span>{labels.share}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="v5-ctx-item v5-ctx-item-accent"
              onClick={() => jumpTo("hero")}
            >
              <ArrowUp size={15} strokeWidth={2} aria-hidden="true" />
              <span>{labels.backTop}</span>
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="v5-ctx-toast" role="status" aria-live="polite">
          <Check size={14} strokeWidth={2.5} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}
