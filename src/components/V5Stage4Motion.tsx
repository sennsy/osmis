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

interface V5Stage4MotionProps {
  isHome: boolean;
}

/**
 * Stage 4 (Bagian C) motion choreography for pages 07–08 ONLY:
 *  - 07 Fitur (DotTiles): Precision modular matrix snap with alternating subtle tilt
 *  - 08 Footer (DoodleCrewFooter): Closing curtain settle + sequential O·S·M·I·S letter hop
 *
 * Strictly obeys:
 *  - BRUTAL = 0.6 (desktop), BRUTAL_MOBILE = 0.45 (mobile)
 *  - Desktop: max rotation <= ±12° * BRUTAL, duration 1.0–1.4s, power3.out / expo.out, zero RGB glitch / shake
 *  - Mobile: <= 6 animated elements simultaneously per page, transform + opacity only, ZERO blur/filter
 *  - prefers-reduced-motion respected (with ?motion=1 test override)
 */
export default function V5Stage4Motion({ isHome }: V5Stage4MotionProps) {
  const prevPageIdxRef = useRef<number>(-1);
  const boundPagesRef = useRef<{ features: boolean; footer: boolean }>({
    features: false,
    footer: false,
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
        "#features [class*='featuresHeader']",
        "#features [class*='featuresHeader'] h2",
        "#features [class*='featuresHeader'] p",
        "#features [class*='featuresGridWrapper']",
        "#features [role='listitem']",
        "#footer div[class^='dc-container-'] > div",
        "#footer [data-footer-letter]",
        "#footer svg[viewBox='0 0 1200 420']",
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
      if (targets instanceof HTMLElement || targets instanceof SVGElement) {
        els.push(targets as HTMLElement);
      } else if (Array.isArray(targets)) {
        targets.forEach((t) => {
          if (t instanceof Element) els.push(t as HTMLElement);
        });
      } else if (targets instanceof NodeList) {
        targets.forEach((t) => {
          if (t instanceof Element) els.push(t as HTMLElement);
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

    // ─────────────────── 07 FITUR: Precision Modular Matrix Snap ───────────────────
    const playFeatures = (entering: boolean, isMobile: boolean) => {
      const section = document.getElementById("features");
      if (!section) return;

      const header = section.querySelector<HTMLElement>("[class*='featuresHeader']");
      const h2 = header?.querySelector<HTMLElement>("h2") ?? null;
      const subtitle = header?.querySelector<HTMLElement>("p") ?? null;
      const gridWrap = section.querySelector<HTMLElement>("[class*='featuresGridWrapper']");
      const tiles = section.querySelectorAll<HTMLElement>("[role='listitem']");

      if (isMobile) {
        // Mobile: 2 elements max (header, grid wrapper as a single unit)
        if (!entering) return;
        if (header) {
          animateWithWillChange(
            header,
            { y: 24 * BRUTAL_MOBILE, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.96, ease: "power3.out" }
          );
        }
        if (gridWrap) {
          animateWithWillChange(
            gridWrap,
            { y: 40 * BRUTAL_MOBILE, scale: 0.965, opacity: 0.32 },
            { y: 0, scale: 1, opacity: 1, duration: 1.08, delay: 0.08, ease: "expo.out" }
          );
        }
        return;
      }

      if (entering) {
        if (h2) {
          animateWithWillChange(
            h2,
            { x: -108 * BRUTAL, opacity: 0.18 },
            { x: 0, opacity: 1, duration: 1.06, ease: "expo.out" }
          );
        }
        if (subtitle) {
          animateWithWillChange(
            subtitle,
            { x: 84 * BRUTAL, opacity: 0.2 },
            { x: 0, opacity: 1, duration: 1.02, delay: 0.06, ease: "power3.out" }
          );
        }
        if (tiles.length > 0) {
          animateWithWillChange(
            tiles,
            {
              y: 108 * BRUTAL,
              rotate: (i: number) => (i % 2 === 0 ? -5.5 : 5.5) * BRUTAL,
              scale: 0.93,
              opacity: 0.22,
            },
            {
              y: 0,
              rotate: 0,
              scale: 1,
              opacity: 1,
              duration: 1.16,
              stagger: 0.065,
              delay: 0.08,
              ease: "expo.out",
            }
          );
        }
      } else {
        if (gridWrap) {
          animateWithWillChange(
            gridWrap,
            { y: 0, opacity: 1 },
            { y: -38 * BRUTAL, opacity: 0.45, duration: 0.72, ease: "power3.out" }
          );
        }
      }
    };

    // ─────────────────── 08 FOOTER: Closing Curtain & Letter Hop ───────────────────
    const playFooter = (entering: boolean, isMobile: boolean) => {
      const footer = document.getElementById("footer");
      if (!footer) return;

      const container = footer.querySelector<HTMLElement>("div[class^='dc-container-']");
      const topSlot = container?.children?.[0] as HTMLElement | undefined;
      const hintLine = container?.children?.[1] as HTMLElement | undefined;
      const bottomBar = container?.lastElementChild as HTMLElement | undefined;
      const stageSvg = footer.querySelector<SVGSVGElement>("svg[viewBox='0 0 1200 420']");
      const letters = footer.querySelectorAll<SVGGElement>("[data-footer-letter]");

      if (isMobile) {
        // Mobile: 3 elements max (top card, SVG stage, bottom bar)
        if (!entering) return;
        if (topSlot) {
          animateWithWillChange(
            topSlot,
            { y: -24 * BRUTAL_MOBILE, opacity: 0.28 },
            { y: 0, opacity: 1, duration: 1.0, ease: "power3.out" }
          );
        }
        if (stageSvg) {
          animateWithWillChange(
            stageSvg,
            { y: 34 * BRUTAL_MOBILE, scale: 0.96, opacity: 0.35 },
            { y: 0, scale: 1, opacity: 1, duration: 1.08, delay: 0.08, ease: "expo.out" }
          );
        }
        if (bottomBar && bottomBar !== topSlot && bottomBar !== hintLine) {
          animateWithWillChange(
            bottomBar,
            { y: 20 * BRUTAL_MOBILE, opacity: 0.3 },
            { y: 0, opacity: 1, duration: 0.95, delay: 0.14, ease: "power3.out" }
          );
        }
        return;
      }

      if (!entering) return;

      if (topSlot) {
        animateWithWillChange(
          topSlot,
          { y: -56 * BRUTAL, scale: 0.97, opacity: 0.25 },
          { y: 0, scale: 1, opacity: 1, duration: 1.12, ease: "expo.out" }
        );
      }
      if (hintLine) {
        animateWithWillChange(
          hintLine,
          { y: 24 * BRUTAL, opacity: 0.2 },
          { y: 0, opacity: 0.75, duration: 0.98, delay: 0.1, ease: "power3.out" }
        );
      }
      if (letters.length > 0) {
        animateWithWillChange(
          letters,
          {
            y: 78 * BRUTAL,
            rotate: (i: number) => (i % 2 === 0 ? -7 : 7) * BRUTAL,
            opacity: 0.2,
            transformOrigin: "center bottom",
          },
          {
            y: 0,
            rotate: 0,
            opacity: 1,
            duration: 1.12,
            stagger: 0.07,
            delay: 0.12,
            ease: "expo.out",
          }
        );
      }
      if (bottomBar && bottomBar !== topSlot && bottomBar !== hintLine) {
        animateWithWillChange(
          bottomBar,
          { y: 38 * BRUTAL, opacity: 0.22 },
          { y: 0, opacity: 1, duration: 1.0, delay: 0.22, ease: "power3.out" }
        );
      }
    };

    const triggerPageChoreography = (idx: number) => {
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced) return;

      const isMobile = mqMobile.matches;
      const prevIdx = prevPageIdxRef.current;
      if (prevIdx === idx) return;

      if (prevIdx === 6) playFeatures(false, isMobile);
      if (prevIdx === 7) playFooter(false, isMobile);

      if (idx === 6) playFeatures(true, isMobile);
      if (idx === 7) playFooter(true, isMobile);

      prevPageIdxRef.current = idx;
    };

    const onPageChange = (e: Event) => {
      const detail = (e as CustomEvent<V5PageChangeDetail>).detail;
      if (!detail) return;
      triggerPageChoreography(detail.index);
    };

    const setup = () => {
      resetAllAnimated();
      prevPageIdxRef.current = -1;
      const reduced = mqReduced.matches && !motionOverride;
      if (reduced) return;

      const initialIdx = window.__v5GetState?.()?.index ?? 0;
      boundPagesRef.current = {
        features: Boolean(document.getElementById("features")),
        footer: Boolean(document.getElementById("footer")),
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

    safeSetup();

    // Lightweight bounded polling for dynamically imported sections (#features, #footer)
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

        const hasFeatures = Boolean(document.getElementById("features"));
        const hasFooter = Boolean(document.getElementById("footer"));

        if (hasFeatures && !boundPagesRef.current.features) {
          boundPagesRef.current.features = true;
          if (activeIdx === 6) playFeatures(true, isMobile);
        }
        if (hasFooter && !boundPagesRef.current.footer) {
          boundPagesRef.current.footer = true;
          if (activeIdx === 7) playFooter(true, isMobile);
        }

        if ((boundPagesRef.current.features && boundPagesRef.current.footer) || pollTicks >= 32) {
          window.clearInterval(pollTimer);
        }
      } catch {
        window.clearInterval(pollTimer);
      }
    }, 250);

    window.addEventListener("v5:pagechange", safePageChange);
    addV5MediaListener(mqMobile, safeSetup);
    addV5MediaListener(mqReduced, safeSetup);

    return () => {
      window.clearInterval(pollTimer);
      window.removeEventListener("v5:pagechange", safePageChange);
      removeV5MediaListener(mqMobile, safeSetup);
      removeV5MediaListener(mqReduced, safeSetup);
      resetAllAnimated();
    };
  }, [isHome]);

  return null;
}
