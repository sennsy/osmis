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

interface V5Stage3MotionProps {
  isHome: boolean;
}

/**
 * Stage 3 (Bagian C) motion choreography for pages 04–06 ONLY:
 *  - 04 Pengurus saat ini: Architectural drafting rule draw & calm editorial baseline rise
 *  - 05 Divisi: Orbital swing-in + stepped card pulse synced to v5:stepchange
 *  - 06 Galeri: Asymmetric masonry column cascade (odd/even opposing velocities)
 *
 * Strictly obeys:
 *  - BRUTAL = 0.6 (desktop), BRUTAL_MOBILE = 0.45 (mobile)
 *  - Desktop: max rotation <= ±12° * BRUTAL, duration 1.0–1.4s, power3.out / expo.out, zero RGB glitch / shake
 *  - Mobile: <= 6 animated elements simultaneously per page, transform + opacity only, ZERO blur/filter
 *  - prefers-reduced-motion respected (with ?motion=1 test override)
 */
export default function V5Stage3Motion({ isHome }: V5Stage3MotionProps) {
  const prevPageIdxRef = useRef<number>(-1);
  const prevDivStepRef = useRef<number>(-1);
  const boundPagesRef = useRef<{ org: boolean; div: boolean; gallery: boolean }>({
    org: false,
    div: false,
    gallery: false,
  });

  useEffect(() => {
    if (!isHome || typeof window === "undefined") return;

    const mqMobile = window.matchMedia(MOBILE_QUERY);
    const mqReduced = window.matchMedia(REDUCED_MOTION_QUERY);
    const motionOverride = hasMotionOverride();

    const clearProps = (el: Element | null) => {
      if (!el) return;
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "transform,opacity,willChange" });
    };

    const resetAllAnimated = () => {
      const selectors = [
        "#organization [class*='headerTop'] > [class*='line']",
        "#organization [class*='headerTop'] > span",
        "#organization [class*='header'] h2",
        "#organization [class*='header'] h3",
        "#organization [class*='header'] p",
        "#organization [class*='container'] > :last-child",
        "#divisions .dsh-plates",
        "#divisions .dsh-head",
        "#divisions .dsh-card",
        "#divisions .dsh-pager",
        "#divisions .dsh-strip",
        "#divisions .dsh-strip .dsh-th",
        "#gallery [class*='header']",
        "#gallery [class*='header'] h2",
        "#gallery [class*='header'] p",
        "#gallery [class*='foldersGrid']",
        "#gallery [data-gallery-cell]",
        "#gallery [class*='loadMoreContainer']",
      ];
      selectors.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => clearProps(el));
      });
    };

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

    // ─────────────────── 04 PENGURUS: Architectural Rule Draw & Calm Rise ───────────────────
    const playOrganization = (entering: boolean, isMobile: boolean) => {
      const section = document.getElementById("organization");
      if (!section) return;

      const container = section.querySelector<HTMLElement>("[class*='container']");
      const header = section.querySelector<HTMLElement>("[class*='header']");
      const rule = section.querySelector<HTMLElement>("[class*='headerTop'] > [class*='line']");
      const yearLabel = section.querySelector<HTMLElement>("[class*='headerTop'] > span");
      const h2 = header?.querySelector<HTMLElement>("h2") ?? null;
      const h3 = header?.querySelector<HTMLElement>("h3") ?? null;
      const subtitle = header?.querySelector<HTMLElement>("p") ?? null;
      const showcase =
        container && container.lastElementChild && container.lastElementChild !== header
          ? (container.lastElementChild as HTMLElement)
          : null;

      if (isMobile) {
        // Mobile: 3 elements max, transform + opacity only
        if (!entering) return;
        if (rule) {
          animateWithWillChange(
            rule,
            { scaleX: 0.08, transformOrigin: "left center" },
            { scaleX: 1, duration: 1.0, ease: "expo.out" },
            "transform"
          );
        }
        if (header) {
          animateWithWillChange(
            header,
            { y: 26 * BRUTAL_MOBILE, opacity: 0.28 },
            { y: 0, opacity: 1, duration: 1.0, ease: "power3.out" }
          );
        }
        if (showcase) {
          animateWithWillChange(
            showcase,
            { y: 38 * BRUTAL_MOBILE, opacity: 0.35 },
            { y: 0, opacity: 1, duration: 1.08, delay: 0.08, ease: "expo.out" }
          );
        }
        return;
      }

      if (entering) {
        if (rule) {
          animateWithWillChange(
            rule,
            { scaleX: 0.04, transformOrigin: "left center" },
            { scaleX: 1, duration: 1.2, ease: "expo.out" },
            "transform"
          );
        }
        if (yearLabel) {
          animateWithWillChange(
            yearLabel,
            { x: -75 * BRUTAL, opacity: 0.15 },
            { x: 0, opacity: 1, duration: 1.05, ease: "power3.out" }
          );
        }
        if (h2) {
          animateWithWillChange(
            h2,
            { x: 110 * BRUTAL, opacity: 0.18 },
            { x: 0, opacity: 1, duration: 1.15, ease: "expo.out" }
          );
        }
        if (h3) {
          animateWithWillChange(
            h3,
            { x: -64 * BRUTAL, opacity: 0.2 },
            { x: 0, opacity: 1, duration: 1.08, delay: 0.06, ease: "power3.out" }
          );
        }
        if (subtitle) {
          animateWithWillChange(
            subtitle,
            { y: 32 * BRUTAL, opacity: 0.2 },
            { y: 0, opacity: 0.78, duration: 1.02, delay: 0.12, ease: "power3.out" }
          );
        }
        if (showcase) {
          animateWithWillChange(
            showcase,
            { y: 92 * BRUTAL, scale: 0.955, opacity: 0.3 },
            { y: 0, scale: 1, opacity: 1, duration: 1.25, delay: 0.1, ease: "expo.out" }
          );
        }
      } else {
        if (showcase) {
          animateWithWillChange(
            showcase,
            { y: 0, scale: 1, opacity: 1 },
            { y: -44 * BRUTAL, scale: 0.975, opacity: 0.55, duration: 0.75, ease: "power3.out" }
          );
        }
      }
    };

    // ─────────────────── 05 DIVISI: Orbital Swing & Step Pulse ───────────────────
    const playDivisions = (entering: boolean, isMobile: boolean) => {
      const section = document.getElementById("divisions");
      if (!section) return;

      const plates = section.querySelector<HTMLElement>(".dsh-plates");
      const head = section.querySelector<HTMLElement>(".dsh-head");
      const card = section.querySelector<HTMLElement>(".dsh-card");
      const pager = section.querySelector<HTMLElement>(".dsh-pager");
      const strip = section.querySelector<HTMLElement>(".dsh-strip");
      const thumbs = section.querySelectorAll<HTMLElement>(".dsh-strip .dsh-th");

      if (isMobile) {
        // Mobile: 4 elements max (strip animated as a single wrapper, not individual thumbs)
        if (!entering) return;
        if (plates) {
          animateWithWillChange(
            plates,
            { y: -26 * BRUTAL_MOBILE, scale: 0.92, opacity: 0.35 },
            { y: 0, scale: 1, opacity: 1, duration: 1.05, ease: "expo.out" }
          );
        }
        if (head) {
          animateWithWillChange(
            head,
            { y: 20 * BRUTAL_MOBILE, opacity: 0.28 },
            { y: 0, opacity: 1, duration: 0.98, delay: 0.05, ease: "power3.out" }
          );
        }
        if (card) {
          animateWithWillChange(
            card,
            { y: 34 * BRUTAL_MOBILE, opacity: 0.32 },
            { y: 0, opacity: 1, duration: 1.08, delay: 0.1, ease: "expo.out" }
          );
        }
        if (strip) {
          animateWithWillChange(
            strip,
            { y: 24 * BRUTAL_MOBILE, opacity: 0.28 },
            { y: 0, opacity: 1, duration: 1.0, delay: 0.16, ease: "power3.out" }
          );
        }
        return;
      }

      if (entering) {
        if (plates) {
          animateWithWillChange(
            plates,
            { x: -135 * BRUTAL, rotate: -11 * BRUTAL, scale: 0.92, opacity: 0.35 },
            { x: 0, rotate: 0, scale: 1, opacity: 1, duration: 1.25, ease: "expo.out" }
          );
        }
        if (pager) {
          animateWithWillChange(
            pager,
            { x: -56 * BRUTAL, opacity: 0.2 },
            { x: 0, opacity: 1, duration: 1.05, delay: 0.08, ease: "power3.out" }
          );
        }
        if (card) {
          animateWithWillChange(
            card,
            { x: 175 * BRUTAL, rotate: 5.5 * BRUTAL, opacity: 0.25 },
            { x: 0, rotate: 0, opacity: 1, duration: 1.22, delay: 0.08, ease: "expo.out" }
          );
        }
        if (thumbs.length > 0) {
          animateWithWillChange(
            thumbs,
            {
              y: 64 * BRUTAL,
              rotate: (i: number) => (i % 2 === 0 ? -8 : 8) * BRUTAL,
              opacity: 0.15,
            },
            {
              y: 0,
              rotate: 0,
              opacity: 1,
              duration: 1.05,
              stagger: 0.06,
              delay: 0.14,
              ease: "expo.out",
            }
          );
        }
        prevDivStepRef.current = window.__v5StepRegistry?.divisions?.getStep() ?? 0;
      } else {
        if (card) {
          animateWithWillChange(
            card,
            { x: 0, opacity: 1 },
            { x: 120 * BRUTAL, opacity: 0.35, duration: 0.75, ease: "power3.out" }
          );
        }
      }
    };

    const playDivisionStepPulse = (nextStep: number, isMobile: boolean) => {
      if (isMobile) return;
      if (prevDivStepRef.current === -1 || prevDivStepRef.current === nextStep) {
        prevDivStepRef.current = nextStep;
        return;
      }
      prevDivStepRef.current = nextStep;

      const card = document.querySelector<HTMLElement>("#divisions .dsh-card");
      if (card) {
        animateWithWillChange(
          card,
          { y: 20 * BRUTAL, scale: 0.98 },
          { y: 0, scale: 1, duration: 0.72, ease: "power3.out" },
          "transform"
        );
      }
    };

    // ─────────────────── 06 GALERI: Asymmetric Masonry Cascade ───────────────────
    const playGallery = (entering: boolean, isMobile: boolean) => {
      const section = document.getElementById("gallery");
      if (!section) return;

      const header = section.querySelector<HTMLElement>("[class*='header']");
      const h2 = header?.querySelector<HTMLElement>("h2") ?? null;
      const subtitle = header?.querySelector<HTMLElement>("p") ?? null;
      const grid = section.querySelector<HTMLElement>("[class*='foldersGrid']");
      const cells = section.querySelectorAll<HTMLElement>("[data-gallery-cell]");
      const loadMore = section.querySelector<HTMLElement>("[class*='loadMoreContainer']");

      if (isMobile) {
        // Mobile: 3 elements max (header, grid container, CTA button) — zero per-card lag on Realme 5i
        if (!entering) return;
        if (header) {
          animateWithWillChange(
            header,
            { y: -22 * BRUTAL_MOBILE, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.95, ease: "power3.out" }
          );
        }
        if (grid) {
          animateWithWillChange(
            grid,
            { y: 38 * BRUTAL_MOBILE, opacity: 0.32 },
            { y: 0, opacity: 1, duration: 1.08, delay: 0.06, ease: "expo.out" }
          );
        }
        if (loadMore) {
          animateWithWillChange(
            loadMore,
            { y: 22 * BRUTAL_MOBILE, opacity: 0.3 },
            { y: 0, opacity: 1, duration: 0.95, delay: 0.14, ease: "power3.out" }
          );
        }
        return;
      }

      if (entering) {
        if (h2) {
          animateWithWillChange(
            h2,
            { y: -64 * BRUTAL, opacity: 0.18 },
            { y: 0, opacity: 1, duration: 1.05, ease: "expo.out" }
          );
        }
        if (subtitle) {
          animateWithWillChange(
            subtitle,
            { x: 96 * BRUTAL, opacity: 0.18 },
            { x: 0, opacity: 1, duration: 1.1, delay: 0.06, ease: "power3.out" }
          );
        }
        if (cells.length > 0) {
          animateWithWillChange(
            cells,
            {
              y: (i: number) => ((i % 3) % 2 === 0 ? 155 : -95) * BRUTAL,
              rotate: (i: number) => ([-6, 4.5, -5.5][i % 3] ?? 0) * BRUTAL,
              scale: 0.94,
              opacity: 0.22,
            },
            {
              y: 0,
              rotate: 0,
              scale: 1,
              opacity: 1,
              duration: 1.22,
              stagger: 0.055,
              delay: 0.06,
              ease: "expo.out",
            }
          );
        }
        if (loadMore) {
          animateWithWillChange(
            loadMore,
            { y: 52 * BRUTAL, opacity: 0.2 },
            { y: 0, opacity: 1, duration: 1.02, delay: 0.2, ease: "power3.out" }
          );
        }
      } else {
        if (loadMore) {
          animateWithWillChange(
            loadMore,
            { y: 0, opacity: 1 },
            { y: 32 * BRUTAL, opacity: 0.4, duration: 0.7, ease: "power3.out" }
          );
        }
      }
    };

    const triggerPageChoreography = (idx: number) => {
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced) return;

      const isMobile = mqMobile.matches;
      const prevIdx = prevPageIdxRef.current;
      if (prevIdx === idx) return;

      if (prevIdx === 3) playOrganization(false, isMobile);
      if (prevIdx === 4) playDivisions(false, isMobile);
      if (prevIdx === 5) playGallery(false, isMobile);

      if (idx === 3) playOrganization(true, isMobile);
      if (idx === 4) playDivisions(true, isMobile);
      if (idx === 5) playGallery(true, isMobile);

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
      const state = window.__v5GetState?.();
      if (!state || state.id !== "divisions") return;
      const nextStep = window.__v5StepRegistry?.divisions?.getStep() ?? 0;
      playDivisionStepPulse(nextStep, mqMobile.matches);
    };

    const setup = () => {
      resetAllAnimated();
      prevPageIdxRef.current = -1;
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced) return;

      const initialIdx = window.__v5GetState?.()?.index ?? 0;
      boundPagesRef.current = {
        org: Boolean(document.getElementById("organization")),
        div: Boolean(document.getElementById("divisions")),
        gallery: Boolean(document.getElementById("gallery")),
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

    // Lightweight bounded polling for dynamically imported sections (#organization, #divisions, #gallery)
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

        const hasOrg = Boolean(document.getElementById("organization"));
        const hasDiv = Boolean(document.getElementById("divisions"));
        const hasGallery = Boolean(document.getElementById("gallery"));

        if (hasOrg && !boundPagesRef.current.org) {
          boundPagesRef.current.org = true;
          if (activeIdx === 3) playOrganization(true, isMobile);
        }
        if (hasDiv && !boundPagesRef.current.div) {
          boundPagesRef.current.div = true;
          if (activeIdx === 4) playDivisions(true, isMobile);
        }
        if (hasGallery && !boundPagesRef.current.gallery) {
          boundPagesRef.current.gallery = true;
          if (activeIdx === 5) playGallery(true, isMobile);
        }

        if (
          (boundPagesRef.current.org && boundPagesRef.current.div && boundPagesRef.current.gallery) ||
          pollTicks >= 32
        ) {
          window.clearInterval(pollTimer);
        }
      } catch {
        window.clearInterval(pollTimer);
      }
    }, 250);

    window.addEventListener("v5:pagechange", safePageChange);
    window.addEventListener("v5:stepchange", safeStepChange);
    addV5MediaListener(mqMobile, safeSetup);
    addV5MediaListener(mqReduced, safeSetup);

    return () => {
      window.clearInterval(pollTimer);
      window.removeEventListener("v5:pagechange", safePageChange);
      window.removeEventListener("v5:stepchange", safeStepChange);
      removeV5MediaListener(mqMobile, safeSetup);
      removeV5MediaListener(mqReduced, safeSetup);
      resetAllAnimated();
    };
  }, [isHome]);

  return null;
}
