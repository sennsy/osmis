"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import styles from "./animated-theme-toggler.module.css";

type AnimatedThemeTogglerProps = {
  className?: string;
  iconSize?: number;
  title?: string;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
  };
};

function readIsDark(): boolean {
  if (typeof document === "undefined") return false;
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr) return attr === "dark";
  return document.documentElement.classList.contains("dark");
}

export const AnimatedThemeToggler = ({
  className,
  iconSize = 18,
  title = "Ubah Tema Terang / Gelap",
}: AnimatedThemeTogglerProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDarkMode(readIsDark());

    const syncTheme = () => {
      setDarkMode(readIsDark());
    };

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (resolvedTheme === "dark" || resolvedTheme === "light") {
      setDarkMode(resolvedTheme === "dark");
    }
  }, [mounted, resolvedTheme]);

  const onToggle = useCallback(async () => {
    if (!buttonRef.current) return;

    const toggled = !readIsDark();
    const nextTheme = toggled ? "dark" : "light";

    const applyTheme = () => {
      setDarkMode(toggled);
      document.documentElement.setAttribute("data-theme", nextTheme);
      document.documentElement.classList.toggle("dark", toggled);
      try {
        localStorage.setItem("theme", nextTheme);
      } catch {
        // ignore storage errors
      }
      setTheme(nextTheme);
    };

    const doc = document as ViewTransitionDocument;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (typeof doc.startViewTransition !== "function" || prefersReducedMotion) {
      applyTheme();
      return;
    }

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyTheme();
      });
    });

    await transition.ready;

    const { left, top, width, height } = buttonRef.current.getBoundingClientRect();
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    const maxDistance = Math.hypot(
      Math.max(centerX, window.innerWidth - centerX),
      Math.max(centerY, window.innerHeight - centerY)
    );

    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${centerX}px ${centerY}px)`,
          `circle(${maxDistance}px at ${centerX}px ${centerY}px)`,
        ],
      },
      {
        duration: 700,
        easing: "ease-in-out",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  }, [setTheme]);

  return (
    <button
      ref={buttonRef}
      onClick={onToggle}
      aria-label="Switch theme"
      title={title}
      className={cn(styles.toggler, className)}
      type="button"
    >
      {mounted ? (
        <AnimatePresence mode="wait" initial={false}>
          {darkMode ? (
            <motion.span
              key="sun-icon"
              initial={{ opacity: 0, scale: 0.55, rotate: 25 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.33 }}
              className={styles.iconSun}
            >
              <Sun size={iconSize} />
            </motion.span>
          ) : (
            <motion.span
              key="moon-icon"
              initial={{ opacity: 0, scale: 0.55, rotate: -25 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.33 }}
              className={styles.iconMoon}
            >
              <Moon size={iconSize} />
            </motion.span>
          )}
        </AnimatePresence>
      ) : (
        <span className={styles.placeholder} aria-hidden="true" />
      )}
    </button>
  );
};
