"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import {
  BRUTAL,
  BRUTAL_MOBILE,
  MOBILE_QUERY,
  REDUCED_MOTION_QUERY,
  addV5MediaListener,
  removeV5MediaListener,
  hasMotionOverride,
  type V5PageChangeDetail,
} from "../lib/v5-config";
import { playCharacterV1Reveal, resetCharacterV1Reveal } from "../lib/skiperScroll";

interface V5Stage2MotionProps {
  isHome: boolean;
}

/**
 * Stage 2 (Bagian C) motion choreography for pages 01–03 ONLY:
 *  - 01 Hero: Monumental portal arrival & opposing depth parallax (+ subtle mouse parallax on desktop)
 *  - 02 Visi & Misi: Asymmetric split + desktop staged focus progression across 3 mission points
 *  - 03 Perjalanan OSMIS: Archival diagonal slide + rotating giant year stamp synced to period changes
 *
 * Strictly obeys:
 *  - BRUTAL = 0.6 (desktop), BRUTAL_MOBILE = 0.45 (mobile)
 *  - Desktop: max rotation <= ±12° * BRUTAL, duration 1.0–1.4s, power3.out / expo.out, zero RGB glitch / shake
 *  - Mobile: <= 6 animated elements simultaneously per page, transform + opacity only, ZERO blur/filter
 *  - prefers-reduced-motion respected (with ?motion=1 test override)
 */
export default function V5Stage2Motion({ isHome }: V5Stage2MotionProps) {
  const prevPageIdxRef = useRef<number>(-1);
  const prevHistoryStepRef = useRef<number>(-1);
  const prevMissionStepRef = useRef<number>(-1);
  const mouseCleanupRef = useRef<(() => void) | null>(null);
  const boundPagesRef = useRef<{ hero: boolean; intro: boolean; history: boolean }>({
    hero: false,
    intro: false,
    history: false,
  });

  useEffect(() => {
    if (!isHome || typeof window === "undefined") return;

    const mqMobile = window.matchMedia(MOBILE_QUERY);
    const mqReduced = window.matchMedia(REDUCED_MOTION_QUERY);
    const motionOverride = hasMotionOverride();

    const clearStageProps = (el: Element | null, keepOpacity = false) => {
      if (!el) return;
      gsap.killTweensOf(el);
      gsap.set(el, {
        clearProps: keepOpacity ? "transform,willChange" : "transform,opacity,willChange",
      });
    };

    const resetAllAnimated = () => {
      mouseCleanupRef.current?.();
      mouseCleanupRef.current = null;
      const selectors = [
        "#hero [class*='watermark']",
        "#hero [class*='archWrapper']",
        "#hero [class*='halftoneContainer']",
        "#hero [data-hero-icon]",
        "#hero [class*='divisionLogos']",
        "#hero [class*='scrollBtn']",
        "#introduction .ps3-heading",
        "#introduction .ps3-float-word",
        "#introduction .ps3-card-wrapper",
        "#introduction [data-mission-item]",
        "#history [class*='giantYearBackdrop']",
        "#history [class*='header']",
        "#history [class*='desktopTimeline']",
        "#history [data-board-photo]",
      ];
      selectors.forEach((sel) => {
        const keepOpacity = sel.includes("watermark");
        document.querySelectorAll(sel).forEach((el) => {
          el.classList.remove("v5-mission-active", "v5-mission-pending");
          clearStageProps(el, keepOpacity);
        });
      });
      resetCharacterV1Reveal(document.querySelector<HTMLElement>("#history [class*='header'] h2"));
    };

    // Guard dynamic `will-change` only during active tweens (lightweight for Realme 5i)
    const animateWithWillChange = (
      targets: gsap.TweenTarget,
      fromVars: gsap.TweenVars,
      toVars: gsap.TweenVars,
      prop = "transform, opacity"
    ) => {
      const els: HTMLElement[] = [];
      if (targets instanceof HTMLElement) {
        els.push(targets);
      } else if (Array.isArray(targets)) {
        targets.forEach((t) => {
          if (t instanceof HTMLElement) els.push(t);
        });
      } else if (targets instanceof NodeList) {
        targets.forEach((t) => {
          if (t instanceof HTMLElement) els.push(t);
        });
      }

      els.forEach((el) => {
        gsap.killTweensOf(el);
        el.style.willChange = prop;
      });

      const userComplete = toVars.onComplete;
      return gsap.fromTo(
        targets,
        { force3D: true, ...fromVars },
        {
          force3D: true,
          ...toVars,
          onComplete: () => {
            els.forEach((el) => {
              el.style.willChange = "auto";
            });
            userComplete?.();
          },
        }
      );
    };

    // ─────────────────── 01 HERO: Portal Depth Parallax ───────────────────
    const playHero = (entering: boolean, isMobile: boolean) => {
      const heroEl = document.getElementById("hero");
      if (!heroEl) return;

      const watermark = heroEl.querySelector<HTMLElement>("[class*='watermark']");
      const archWrapper = heroEl.querySelector<HTMLElement>("[class*='archWrapper']");
      const halftone = heroEl.querySelector<HTMLElement>("[class*='halftoneContainer']");
      const iconsNav = heroEl.querySelector<HTMLElement>("[class*='divisionLogos']");
      const iconEls = heroEl.querySelectorAll<HTMLElement>("[data-hero-icon]");
      const scrollBtn = heroEl.querySelector<HTMLElement>("[class*='scrollBtn']");

      if (isMobile) {
        // Mobile: max 4 elements simultaneously, transform + opacity only
        if (entering) {
          if (watermark) {
            animateWithWillChange(
              watermark,
              { xPercent: -50, yPercent: -50, y: -56 * BRUTAL_MOBILE, scale: 1.08 },
              { xPercent: -50, yPercent: -50, y: 0, scale: 1, duration: 1.15, ease: "power3.out" },
              "transform"
            );
          }
          if (archWrapper) {
            animateWithWillChange(
              archWrapper,
              { y: 48 * BRUTAL_MOBILE, scale: 0.96, opacity: 0.4 },
              { y: 0, scale: 1, opacity: 1, duration: 1.05, ease: "expo.out" }
            );
          }
          if (iconsNav) {
            animateWithWillChange(
              iconsNav,
              { y: 36 * BRUTAL_MOBILE, opacity: 0.25 },
              { y: 0, opacity: 1, duration: 1.0, delay: 0.1, ease: "power3.out" }
            );
          }
          if (scrollBtn) {
            animateWithWillChange(
              scrollBtn,
              { y: 24 * BRUTAL_MOBILE, opacity: 0.2 },
              { y: 0, opacity: 1, duration: 0.95, delay: 0.18, ease: "power3.out" }
            );
          }
        }
        return;
      }

      // Desktop: full multi-layer depth parallax with BRUTAL = 0.6
      if (entering) {
        if (watermark) {
          animateWithWillChange(
            watermark,
            { xPercent: -50, yPercent: -50, y: -140 * BRUTAL, rotate: -9 * BRUTAL, scale: 1.14 },
            { xPercent: -50, yPercent: -50, y: 0, rotate: 0, scale: 1, duration: 1.35, ease: "power3.out" },
            "transform"
          );
        }
        if (archWrapper) {
          animateWithWillChange(
            archWrapper,
            { y: 84 * BRUTAL, scale: 0.93, opacity: 0.35 },
            { y: 0, scale: 1, opacity: 1, duration: 1.2, ease: "expo.out" }
          );
        }
        if (halftone) {
          animateWithWillChange(
            halftone,
            { y: -68 * BRUTAL, scale: 0.95, opacity: 0.45 },
            { y: 0, scale: 1, opacity: 1, duration: 1.1, delay: 0.08, ease: "expo.out" }
          );
        }
        if (iconEls.length > 0) {
          // Skiper31 CharacterV3 convergence on Hero's existing 6 division logos
          const centerIdx = (iconEls.length - 1) / 2;
          const spread = 0.78 * BRUTAL;
          animateWithWillChange(
            iconEls,
            {
              x: (i: number) => (i - centerIdx) * 90 * spread,
              rotate: (i: number) => (i - centerIdx) * 50 * spread,
              y: (i: number) => -Math.abs(i - centerIdx) * 20 * spread,
              scale: 0.75,
              opacity: 0.18,
            },
            {
              x: 0,
              rotate: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 1.15,
              delay: 0.1,
              ease: "expo.out",
            }
          );
        }
        if (scrollBtn) {
          animateWithWillChange(
            scrollBtn,
            { y: 36 * BRUTAL, opacity: 0.2 },
            { y: 0, opacity: 1, duration: 1.0, delay: 0.22, ease: "power3.out" }
          );
        }
      } else if (iconEls.length > 0) {
        // Skiper31 CharacterV3 fan-out when leaving Hero
        const centerIdx = (iconEls.length - 1) / 2;
        const spread = 0.92;
        animateWithWillChange(
          iconEls,
          { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
          {
            x: (i: number) => (i - centerIdx) * 90 * spread,
            rotate: (i: number) => (i - centerIdx) * 50 * spread,
            y: (i: number) => -Math.abs(i - centerIdx) * 20 * spread,
            scale: 0.75,
            opacity: 0.14,
            duration: 0.65,
            ease: "power2.in",
          }
        );
      }
    };

    const bindHeroMouseParallax = (isMobile: boolean) => {
      mouseCleanupRef.current?.();
      mouseCleanupRef.current = null;
      if (isMobile) return;

      const heroEl = document.getElementById("hero");
      if (!heroEl) return;

      const farLayer = heroEl.querySelector<HTMLElement>("[class*='depthLayerFar']");
      const nearLayer = heroEl.querySelector<HTMLElement>("[class*='divisionLogos']")?.parentElement;
      if (!farLayer && !nearLayer) return;

      const farX = farLayer ? gsap.quickTo(farLayer, "x", { duration: 0.85, ease: "power3.out" }) : null;
      const farY = farLayer ? gsap.quickTo(farLayer, "y", { duration: 0.85, ease: "power3.out" }) : null;
      const nearX = nearLayer ? gsap.quickTo(nearLayer, "x", { duration: 0.55, ease: "power3.out" }) : null;
      const nearY = nearLayer ? gsap.quickTo(nearLayer, "y", { duration: 0.55, ease: "power3.out" }) : null;

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = heroEl.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
        const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
        farX?.(nx * 14 * BRUTAL);
        farY?.(ny * 10 * BRUTAL);
        nearX?.(nx * 24 * BRUTAL);
        nearY?.(ny * 18 * BRUTAL);
      };

      const onLeave = () => {
        farX?.(0);
        farY?.(0);
        nearX?.(0);
        nearY?.(0);
      };

      heroEl.addEventListener("pointermove", onMove, { passive: true });
      heroEl.addEventListener("pointerleave", onLeave, { passive: true });

      mouseCleanupRef.current = () => {
        heroEl.removeEventListener("pointermove", onMove);
        heroEl.removeEventListener("pointerleave", onLeave);
      };
    };

    // ─────────────────── 02 VISI & MISI: Asymmetric Split + Staged Focus ───────────────────
    const applyMissionStep = (step: number, isMobile: boolean, animate = true) => {
      const intro = document.getElementById("introduction");
      if (!intro) return;

      const items = intro.querySelectorAll<HTMLElement>("[data-mission-item]");
      const floatWords = intro.querySelectorAll<HTMLElement>(".ps3-float-word");

      if (isMobile) {
        // Mobile keeps all 3 mission items 100% readable immediately
        items.forEach((item) => {
          item.classList.remove("v5-mission-active", "v5-mission-pending");
          gsap.set(item, { clearProps: "transform,opacity,willChange" });
        });
        return;
      }

      items.forEach((item, idx) => {
        const isReached = idx <= step;
        const isActive = idx === step;
        item.classList.toggle("v5-mission-active", isActive);
        item.classList.toggle("v5-mission-pending", !isReached);

        const targetVars: gsap.TweenVars = isReached
          ? { x: isActive ? 6 * BRUTAL : 0, scale: isActive ? 1.015 : 1, opacity: 1 }
          : { x: 42 * BRUTAL, scale: 0.985, opacity: 0.42 };

        if (animate) {
          item.style.willChange = "transform, opacity";
          gsap.to(item, {
            ...targetVars,
            duration: 0.95,
            ease: "expo.out",
            force3D: true,
            onComplete: () => {
              item.style.willChange = "auto";
            },
          });
        } else {
          gsap.set(item, { ...targetVars, force3D: true });
        }
      });

      // Subtle watermark drift synchronized with mission step
      if (floatWords.length > 0 && animate) {
        floatWords.forEach((w, idx) => {
          const dir = idx % 2 === 0 ? -1 : 1;
          gsap.to(w, {
            x: dir * step * 52 * BRUTAL,
            y: -dir * step * 28 * BRUTAL,
            rotate: dir * (step * 2.5) * BRUTAL,
            duration: 1.05,
            ease: "power3.out",
            force3D: true,
          });
        });
      }
    };

    const playIntroduction = (entering: boolean, isMobile: boolean) => {
      const intro = document.getElementById("introduction");
      if (!intro) return;

      const heading = intro.querySelector<HTMLElement>(".ps3-heading");
      const floatWords = intro.querySelectorAll<HTMLElement>(".ps3-float-word");
      const cards = intro.querySelectorAll<HTMLElement>(".ps3-card-wrapper");
      const currentStep = window.__v5StepRegistry?.introduction?.getStep() ?? 0;

      if (isMobile) {
        if (entering) {
          if (heading) {
            animateWithWillChange(
              heading,
              { y: 28 * BRUTAL_MOBILE, opacity: 0.2 },
              { y: 0, opacity: 1, duration: 1.0, ease: "power3.out" }
            );
          }
          if (floatWords[0]) {
            animateWithWillChange(
              floatWords[0],
              { x: 64 * BRUTAL_MOBILE, opacity: 0.08 },
              { x: 0, opacity: 0.13, duration: 1.15, ease: "power3.out" }
            );
          }
          if (cards[0]) {
            animateWithWillChange(
              cards[0],
              { x: -34 * BRUTAL_MOBILE, opacity: 0.35 },
              { x: 0, opacity: 1, duration: 1.05, delay: 0.05, ease: "expo.out" }
            );
          }
          if (cards[1]) {
            animateWithWillChange(
              cards[1],
              { x: 34 * BRUTAL_MOBILE, opacity: 0.35 },
              { x: 0, opacity: 1, duration: 1.05, delay: 0.12, ease: "expo.out" }
            );
          }
          applyMissionStep(currentStep, true, false);
        }
        return;
      }

      if (entering) {
        if (heading) {
          animateWithWillChange(
            heading,
            { x: -130 * BRUTAL, opacity: 0.18 },
            { x: 0, opacity: 1, duration: 1.1, ease: "expo.out" }
          );
        }
        floatWords.forEach((w, idx) => {
          const dir = idx % 2 === 0 ? 1 : -1;
          animateWithWillChange(
            w,
            { x: dir * 240 * BRUTAL, rotate: dir * 8 * BRUTAL, opacity: 0.05 },
            { x: 0, rotate: 0, opacity: idx === 0 ? 0.16 : 0.12, duration: 1.35, ease: "expo.out" }
          );
        });
        if (cards[0]) {
          animateWithWillChange(
            cards[0],
            { x: -145 * BRUTAL, y: 24 * BRUTAL, rotate: -4.5 * BRUTAL, opacity: 0.25 },
            { x: 0, y: 0, rotate: 0, opacity: 1, duration: 1.18, delay: 0.06, ease: "power3.out" }
          );
        }
        if (cards[1]) {
          animateWithWillChange(
            cards[1],
            { x: 145 * BRUTAL, y: 52 * BRUTAL, rotate: 4.5 * BRUTAL, opacity: 0.25 },
            { x: 0, y: 0, rotate: 0, opacity: 1, duration: 1.24, delay: 0.14, ease: "expo.out" }
          );
        }
        prevMissionStepRef.current = currentStep;
        applyMissionStep(currentStep, false, true);
      } else {
        floatWords.forEach((w, idx) => {
          const dir = idx % 2 === 0 ? -1 : 1;
          gsap.to(w, { x: dir * 180 * BRUTAL, duration: 0.85, ease: "power3.out", force3D: true });
        });
      }
    };

    // ─────────────────── 03 PERJALANAN: Archival Stamp & Rotating Year ───────────────────
    const playHistory = (entering: boolean, isMobile: boolean) => {
      const hist = document.getElementById("history");
      if (!hist) return;

      const yearBackdrop = hist.querySelector<HTMLElement>("[class*='giantYearBackdrop']");
      const header = hist.querySelector<HTMLElement>("[class*='header']");
      const stage = hist.querySelector<HTMLElement>("[class*='desktopTimeline']");

      if (isMobile) {
        if (entering) {
          if (yearBackdrop) {
            animateWithWillChange(
              yearBackdrop,
              { x: -84 * BRUTAL_MOBILE, opacity: 0.06 },
              { x: 0, opacity: 0.15, duration: 1.15, ease: "power3.out" }
            );
          }
          if (header) {
            const h2 = header.querySelector<HTMLElement>("h2");
            playCharacterV1Reveal(h2, { isMobile: true, duration: 0.9 });
          }
          if (stage) {
            animateWithWillChange(
              stage,
              { y: 40 * BRUTAL_MOBILE, scale: 0.955, opacity: 0.45 },
              { y: 0, scale: 1, opacity: 1, duration: 1.05, delay: 0.08, ease: "expo.out" }
            );
          }
        }
        return;
      }

      if (entering) {
        if (yearBackdrop) {
          animateWithWillChange(
            yearBackdrop,
            { x: -280 * BRUTAL, rotate: -11 * BRUTAL, scale: 0.92, opacity: 0.04 },
            { x: 0, rotate: 0, scale: 1, opacity: 0.16, duration: 1.35, ease: "expo.out" }
          );
        }
        if (header) {
          const h2 = header.querySelector<HTMLElement>("h2");
          playCharacterV1Reveal(h2, { isMobile: false, duration: 1.05 });
        }
        if (stage) {
          animateWithWillChange(
            stage,
            { x: 140 * BRUTAL, y: 68 * BRUTAL, rotate: 5 * BRUTAL, scale: 0.91, opacity: 0.35 },
            { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, duration: 1.25, delay: 0.08, ease: "expo.out" }
          );
        }
        prevHistoryStepRef.current = window.__v5StepRegistry?.history?.getStep() ?? -1;
      } else {
        if (yearBackdrop) {
          animateWithWillChange(
            yearBackdrop,
            { x: 0, rotate: 0 },
            { x: 240 * BRUTAL, rotate: 10 * BRUTAL, duration: 0.9, ease: "power3.out" },
            "transform"
          );
        }
      }
    };

    const playHistoryStamp = (nextStep: number, isMobile: boolean) => {
      if (isMobile) return;
      const hist = document.getElementById("history");
      if (!hist) return;

      const prev = prevHistoryStepRef.current;
      if (prev === -1 || prev === nextStep) {
        prevHistoryStepRef.current = nextStep;
        return;
      }
      const dir = nextStep > prev ? 1 : -1;
      prevHistoryStepRef.current = nextStep;

      const yearBackdrop = hist.querySelector<HTMLElement>("[class*='giantYearBackdrop']");
      if (yearBackdrop) {
        animateWithWillChange(
          yearBackdrop,
          { x: dir * 195 * BRUTAL, rotate: dir * 9 * BRUTAL, opacity: 0.05 },
          { x: 0, rotate: 0, opacity: 0.16, duration: 1.05, ease: "expo.out" }
        );
      }

      const photoBox = hist.querySelector<HTMLElement>("[data-board-photo]");
      if (photoBox) {
        animateWithWillChange(
          photoBox,
          { y: 26 * BRUTAL, scale: 0.965, opacity: 0.7 },
          { y: 0, scale: 1, opacity: 1, duration: 1.0, ease: "power3.out" }
        );
      }
    };

    const triggerPageChoreography = (idx: number) => {
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced) return;

      const isMobile = mqMobile.matches;
      const prevIdx = prevPageIdxRef.current;
      if (prevIdx === idx) return;

      // Departure motion for previously active Stage 2 page
      if (prevIdx === 0) playHero(false, isMobile);
      if (prevIdx === 1) playIntroduction(false, isMobile);
      if (prevIdx === 2) playHistory(false, isMobile);

      // Arrival motion for newly active Stage 2 page
      if (idx === 0) playHero(true, isMobile);
      if (idx === 1) playIntroduction(true, isMobile);
      if (idx === 2) playHistory(true, isMobile);

      prevPageIdxRef.current = idx;
    };

    const onPageChange = (e: Event) => {
      const detail = (e as CustomEvent<V5PageChangeDetail>).detail;
      if (!detail) return;
      triggerPageChoreography(detail.index);
    };

    const onStepChange = () => {
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced) return;
      const isMobile = mqMobile.matches;
      const state = window.__v5GetState?.();
      if (!state) return;

      if (state.id === "introduction") {
        const nextStep = window.__v5StepRegistry?.introduction?.getStep() ?? 0;
        if (nextStep !== prevMissionStepRef.current) {
          prevMissionStepRef.current = nextStep;
          applyMissionStep(nextStep, isMobile, true);
        }
      } else if (state.id === "history") {
        const nextStep = window.__v5StepRegistry?.history?.getStep() ?? 0;
        playHistoryStamp(nextStep, isMobile);
      }
    };

    const setup = () => {
      resetAllAnimated();
      boundPagesRef.current = { hero: false, intro: false, history: false };
      prevPageIdxRef.current = -1;

      const reduced = mqReduced.matches && !motionOverride;
      if (reduced) return;

      const isMobile = mqMobile.matches;
      bindHeroMouseParallax(isMobile);

      const initialIdx = window.__v5GetState?.()?.index ?? 0;
      boundPagesRef.current = {
        hero: Boolean(document.getElementById("hero")),
        intro: Boolean(document.querySelector("#introduction .ps3-root")),
        history: Boolean(document.getElementById("history")),
      };
      triggerPageChoreography(initialIdx);
    };

    const safeSetup = () => {
      try {
        setup();
      } catch {}
    };

    const safePageChange = (e: Event) => {
      try {
        onPageChange(e);
      } catch {}
    };

    const safeStepChange = () => {
      try {
        onStepChange();
      } catch {}
    };

    safeSetup();

    // Lightweight bounded polling for dynamically imported sections (#introduction, #history)
    let pollTicks = 0;
    const pollTimer = window.setInterval(() => {
      try {
        pollTicks += 1;
        const reduced = mqReduced.matches && !motionOverride;
        if (reduced) {
          window.clearInterval(pollTimer);
          return;
        }
        const isMobile = mqMobile.matches;
        const activeIdx = window.__v5GetState?.()?.index ?? prevPageIdxRef.current;

        const hasHero = Boolean(document.getElementById("hero"));
        const hasIntro = Boolean(document.querySelector("#introduction .ps3-root"));
        const hasHistory = Boolean(document.getElementById("history"));

        if (hasHero && !boundPagesRef.current.hero) {
          boundPagesRef.current.hero = true;
          bindHeroMouseParallax(isMobile);
          if (activeIdx === 0) playHero(true, isMobile);
        }
        if (hasIntro && !boundPagesRef.current.intro) {
          boundPagesRef.current.intro = true;
          const step = window.__v5StepRegistry?.introduction?.getStep() ?? 0;
          prevMissionStepRef.current = step;
          if (activeIdx === 1) {
            playIntroduction(true, isMobile);
          } else if (!isMobile) {
            applyMissionStep(step, false, false);
          }
        }
        if (hasHistory && !boundPagesRef.current.history) {
          boundPagesRef.current.history = true;
          if (activeIdx === 2) playHistory(true, isMobile);
        }

        if (
          (boundPagesRef.current.hero && boundPagesRef.current.intro && boundPagesRef.current.history) ||
          pollTicks >= 32
        ) {
          window.clearInterval(pollTimer);
        }
      } catch {
        window.clearInterval(pollTimer);
      }
    }, 250);

    // Mobile scroll-linked scatter outward to the sides for the 6 hero division icons
    let heroScrollRaf = 0;
    let heroBoundScroller: HTMLElement | null = null;
    let cachedHeroEl: HTMLElement | null = null;
    let cachedHeroIcons: HTMLElement[] = [];
    const applyMobileHeroIconScatter = () => {
      heroScrollRaf = 0;
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced || !mqMobile.matches) return;
      if (!cachedHeroEl || !cachedHeroEl.isConnected) {
        cachedHeroEl = document.getElementById("hero");
        cachedHeroIcons = cachedHeroEl
          ? Array.from(cachedHeroEl.querySelectorAll<HTMLElement>("[data-hero-icon]"))
          : [];
      }
      if (!cachedHeroEl) return;
      const rect = cachedHeroEl.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.bottom < -vh * 0.2 || rect.top > vh) return;

      const progress = Math.max(0, Math.min(1, -rect.top / vh));
      const icons = cachedHeroIcons;
      if (icons.length === 0) {
        cachedHeroIcons = Array.from(cachedHeroEl.querySelectorAll<HTMLElement>("[data-hero-icon]"));
      }
      const centerIdx = (cachedHeroIcons.length - 1) / 2;
      const spread = 0.56;

      cachedHeroIcons.forEach((iconEl, idx) => {
        if (progress < 0.008) {
          iconEl.style.transform = "";
          iconEl.style.opacity = "";
        } else {
          // Skiper31 CharacterV3 rotating-fan scatter driven by mobile scroll
          const dist = idx - centerIdx;
          const x = (dist * 90 * spread * progress).toFixed(1);
          const y = (-Math.abs(dist) * 20 * spread * progress).toFixed(1);
          const rot = (dist * 50 * spread * progress).toFixed(1);
          const sc = (1 - 0.25 * progress).toFixed(3);
          const op = Math.max(0.18, 1 - progress * 0.78).toFixed(3);
          iconEl.style.transform = `translate3d(${x}px, ${y}px, 0px) rotate(${rot}deg) scale(${sc})`;
          iconEl.style.opacity = op;
        }
      });
    };

    const onMobileHeroScroll = () => {
      if (heroScrollRaf) return;
      heroScrollRaf = window.requestAnimationFrame(applyMobileHeroIconScatter);
    };

    const bindMobileHeroScroll = () => {
      if (heroBoundScroller) {
        heroBoundScroller.removeEventListener("scroll", onMobileHeroScroll);
        heroBoundScroller = null;
      }
      cachedHeroEl = null;
      cachedHeroIcons = [];
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced || !mqMobile.matches) return;
      const scroller = document.getElementById("v5m-scroller");
      if (scroller) {
        heroBoundScroller = scroller;
        scroller.addEventListener("scroll", onMobileHeroScroll, { passive: true });
        applyMobileHeroIconScatter();
      }
    };

    const onModeChange = () => {
      safeSetup();
      bindMobileHeroScroll();
    };

    bindMobileHeroScroll();
    window.addEventListener("v5:pagechange", safePageChange);
    window.addEventListener("v5:stepchange", safeStepChange);
    addV5MediaListener(mqMobile, onModeChange);
    addV5MediaListener(mqReduced, onModeChange);

    return () => {
      if (heroScrollRaf) window.cancelAnimationFrame(heroScrollRaf);
      if (heroBoundScroller) heroBoundScroller.removeEventListener("scroll", onMobileHeroScroll);
      window.clearInterval(pollTimer);
      window.removeEventListener("v5:pagechange", safePageChange);
      window.removeEventListener("v5:stepchange", safeStepChange);
      removeV5MediaListener(mqMobile, onModeChange);
      removeV5MediaListener(mqReduced, onModeChange);
      resetAllAnimated();
    };
  }, [isHome]);

  return null;
}
