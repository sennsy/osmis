"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  DEBUG_SCROLL,
  MOBILE_QUERY,
  REDUCED_MOTION_QUERY,
  V5_PAGES,
  V5_TOTAL_PAGES,
  addV5MediaListener,
  removeV5MediaListener,
  hasMotionOverride,
  type V5PageChangeDetail,
} from "../lib/v5-config";
import V5DebugOverlay from "./V5DebugOverlay";
import V5Stage2Motion from "./V5Stage2Motion";
import V5Stage3Motion from "./V5Stage3Motion";
import V5Stage4Motion from "./V5Stage4Motion";
import V5ContextMenu from "./V5ContextMenu";

gsap.registerPlugin(ScrollTrigger);

// power4.inOut easing for 0.9–1.1s desktop snap transitions
function easePower4InOut(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

const TRANSITION_DURATION_S = 0.85;
const INERTIA_COOLDOWN_MS = 120;

function getPageElements(): HTMLElement[] {
  return V5_PAGES.map((p) =>
    document.querySelector<HTMLElement>(`[data-v5-page="${p.id}"]`) ||
    document.getElementById(p.id)
  ).filter((el): el is HTMLElement => Boolean(el));
}

function isEditableTarget(target: EventTarget | null): boolean {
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

function isInsideModal(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return Boolean(
    el.closest(
      '[role="dialog"], [class*="modalOverlay"], [class*="gameModalOverlay"], [data-v5-modal], .matra-chat-panel'
    )
  );
}

const overflowYCache = new WeakMap<HTMLElement, boolean>();

function isScrollableOverflow(node: HTMLElement): boolean {
  const cached = overflowYCache.get(node);
  if (cached !== undefined) return cached;
  const tag = node.tagName;
  if (tag === "IMG" || tag === "SVG" || tag === "PATH" || tag === "CANVAS" || tag === "SPAN" || tag === "BUTTON" || tag === "A") {
    overflowYCache.set(node, false);
    return false;
  }
  const oy = window.getComputedStyle(node).overflowY;
  const ok = oy === "auto" || oy === "scroll";
  overflowYCache.set(node, ok);
  return ok;
}

function canInnerElementScroll(
  target: EventTarget | null,
  deltaY: number,
  boundaryEl: HTMLElement | null
): boolean {
  let node = target as HTMLElement | null;
  while (node && node !== boundaryEl && node !== document.body && node !== document.documentElement) {
    if (node.hasAttribute("data-v5-lock-wheel")) return true;
    if (node.scrollHeight > node.clientHeight + 2 && isScrollableOverflow(node)) {
      if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 2) {
        return true;
      }
      if (deltaY < 0 && node.scrollTop > 2) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

export default function V5ScrollController() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const activeIndexRef = useRef(0);
  const lastEmittedRef = useRef<{ idx: number; step: number; isMobile: boolean | null }>({
    idx: -1,
    step: -1,
    isMobile: null,
  });
  const lockUntilRef = useRef(0);
  const isTransitioningRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const verifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [stCount, setStCount] = useState(0);
  const [metrics, setMetrics] = useState({ dpr: 1, innerHeight: 0 });
  const [debugState, setDebugState] = useState<V5PageChangeDetail>({
    index: 0,
    id: V5_PAGES[0].id,
    num: V5_PAGES[0].num,
    label: V5_PAGES[0].label,
    step: 0,
    maxStep: 0,
    total: V5_TOTAL_PAGES,
    topPx: 0,
    isMobile: false,
    scroller: "normal",
    reducedMotion: false,
    motionOverride: false,
    lenisStatus: "disabled",
  });

  const emitState = useCallback(
    (
      index: number,
      opts?: {
        isMobile?: boolean;
        scroller?: string;
        reducedMotion?: boolean;
        motionOverride?: boolean;
        force?: boolean;
      }
    ) => {
      const safeIdx = Math.max(0, Math.min(V5_TOTAL_PAGES - 1, index));
      activeIndexRef.current = safeIdx;
      const def = V5_PAGES[safeIdx];
      const reg = window.__v5StepRegistry?.[def.id];
      const step = reg ? reg.getStep() : 0;
      const maxStep = reg ? reg.getMaxStep() : 0;
      const isMobile = opts?.isMobile ?? window.matchMedia(MOBILE_QUERY).matches;

      const changed =
        opts?.force ||
        lastEmittedRef.current.idx !== safeIdx ||
        lastEmittedRef.current.step !== step ||
        lastEmittedRef.current.isMobile !== isMobile;

      // Avoid runaway React re-renders & event storms on every scroll frame when page hasn't changed
      if (!changed && !DEBUG_SCROLL) {
        return;
      }

      lastEmittedRef.current = { idx: safeIdx, step, isMobile };

      const pageEl =
        document.querySelector<HTMLElement>(`[data-v5-page="${def.id}"]`) ||
        document.getElementById(def.id);
      const topPx = pageEl ? pageEl.getBoundingClientRect().top : 0;

      const detail: V5PageChangeDetail = {
        index: safeIdx,
        id: def.id,
        num: def.num,
        label: def.label,
        step,
        maxStep,
        total: V5_TOTAL_PAGES,
        topPx,
        isMobile,
        scroller: opts?.scroller ?? "normal",
        reducedMotion: opts?.reducedMotion ?? window.matchMedia(REDUCED_MOTION_QUERY).matches,
        motionOverride: opts?.motionOverride ?? hasMotionOverride(),
        lenisStatus: window.__lenis ? "active" : "disabled",
      };

      if (changed || DEBUG_SCROLL) {
        setDebugState(detail);
      }
      if (DEBUG_SCROLL) {
        setStCount(ScrollTrigger.getAll().length);
        setMetrics({
          dpr: window.devicePixelRatio || 1,
          innerHeight: window.innerHeight || 0,
        });
      }

      if (changed) {
        window.dispatchEvent(new CustomEvent<V5PageChangeDetail>("v5:pagechange", { detail }));
      }
    },
    []
  );

  // Measure fixed navbar bottom (including wrapped mobile pill row) with ResizeObserver
  useEffect(() => {
    if (!isHome || typeof window === "undefined") return;

    let prevNavH = 0;
    const updateNavOffset = () => {
      try {
        const nav =
          document.querySelector<HTMLElement>("nav[class*='navbar']") ||
          document.querySelector<HTMLElement>("nav");
        const rect = nav?.getBoundingClientRect();
        const h = rect ? Math.ceil(Math.max(rect.height, rect.bottom)) : 72;
        const clamped = Math.max(48, Math.min(200, h));
        if (Math.abs(clamped - prevNavH) >= 2) {
          prevNavH = clamped;
          document.documentElement.style.setProperty("--v5-nav-offset", `${clamped}px`);
        }
      } catch {}
    };

    updateNavOffset();
    const t1 = setTimeout(updateNavOffset, 150);
    const t2 = setTimeout(updateNavOffset, 500);
    if (document.fonts?.ready) {
      document.fonts.ready.then(updateNavOffset).catch(() => {});
    }
    const nav =
      document.querySelector<HTMLElement>("nav[class*='navbar']") ||
      document.querySelector<HTMLElement>("nav");
    let ro: ResizeObserver | undefined;
    if (nav && typeof ResizeObserver !== "undefined") {
      try {
        ro = new ResizeObserver(updateNavOffset);
        ro.observe(nav);
      } catch {}
    }
    window.addEventListener("resize", updateNavOffset, { passive: true });
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      ro?.disconnect();
      window.removeEventListener("resize", updateNavOffset);
    };
  }, [isHome]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const root = document.documentElement;
    if (!isHome) {
      root.classList.remove("v5-active", "v5m-active");
      window.__v5GoTo = undefined;
      window.__v5GetState = undefined;
      return;
    }

    const mqMobile = window.matchMedia(MOBILE_QUERY);
    const mqReduced = window.matchMedia(REDUCED_MOTION_QUERY);
    const motionOverride = hasMotionOverride();

    let cleanupBranch: (() => void) | undefined;

    const setup = () => {
      cleanupBranch?.();
      cleanupBranch = undefined;
      root.classList.remove("v5-active", "v5m-active");

      const reduced = mqReduced.matches && !motionOverride;
      const isMobile = mqMobile.matches;

      setMetrics({
        dpr: window.devicePixelRatio || 1,
        innerHeight: window.innerHeight || 0,
      });

      // Strictly honor prefers-reduced-motion: normal scroll, zero JS page controller
      if (reduced) {
        ScrollTrigger.defaults({ scroller: undefined });
        emitState(0, {
          isMobile,
          scroller: "normal (reduced-motion)",
          reducedMotion: mqReduced.matches,
          motionOverride,
        });

        window.__v5GoTo = (target) => {
          const def =
            typeof target === "number"
              ? V5_PAGES[Math.max(0, Math.min(V5_TOTAL_PAGES - 1, target))]
              : V5_PAGES.find((p) => p.id === target);
          if (!def) return;
          const el =
            document.querySelector<HTMLElement>(`[data-v5-page="${def.id}"]`) ||
            document.getElementById(def.id);
          el?.scrollIntoView({ behavior: "auto" });
        };
        window.__v5GetState = () => debugState;
        return;
      }

      // ─────────────────── MOBILE PATH (#v5m-scroller) ───────────────────
      if (isMobile) {
        root.classList.add("v5m-active");

        const scroller = document.getElementById("v5m-scroller");
        let refreshTimer: ReturnType<typeof setTimeout> | undefined;
        if (scroller) {
          try {
            ScrollTrigger.defaults({ scroller: "#v5m-scroller" });
          } catch {}
          refreshTimer = setTimeout(() => {
            try {
              ScrollTrigger.refresh();
            } catch {}
          }, 220);
        }

        let pageEls = getPageElements();
        const ensurePageEls = () => {
          if (pageEls.length < V5_TOTAL_PAGES || !pageEls[0]?.isConnected) {
            pageEls = getPageElements();
          }
          return pageEls;
        };
        const scrollerLabel = scroller ? "#v5m-scroller" : "missing";
        const DIVISIONS_IDX = V5_PAGES.findIndex((p) => p.id === "divisions");
        let divTouchBound = false;
        let syncDivTouchListener: (() => void) | undefined;

        const syncFromMobileScroll = (force = false) => {
          const els = ensurePageEls();
          if (!scroller || els.length === 0) return;
          const sRect = scroller.getBoundingClientRect();
          const probeY = sRect.top + (scroller.clientHeight || window.innerHeight || 1) * 0.35;
          let safeIdx = activeIndexRef.current;
          let found = false;
          for (let i = 0; i < els.length; i++) {
            const r = els[i].getBoundingClientRect();
            if (r.top <= probeY && r.bottom > probeY) {
              safeIdx = i;
              found = true;
              break;
            }
          }
          if (!found) {
            let bestDist = Infinity;
            for (let i = 0; i < els.length; i++) {
              const d = Math.abs(els[i].getBoundingClientRect().top - sRect.top);
              if (d < bestDist) {
                bestDist = d;
                safeIdx = i;
              }
            }
          }
          emitState(safeIdx, {
            isMobile: true,
            scroller: scrollerLabel,
            reducedMotion: mqReduced.matches,
            motionOverride,
            force,
          });
          syncDivTouchListener?.();
        };

        let scrollTick = false;
        const scheduleMobileSync = () => {
          if (scrollTick) return;
          scrollTick = true;
          rafRef.current = requestAnimationFrame(() => {
            scrollTick = false;
            syncFromMobileScroll(false);
          });
        };

        scroller?.addEventListener("scroll", scheduleMobileSync, { passive: true });

        let io: IntersectionObserver | undefined;
        if (scroller && typeof IntersectionObserver !== "undefined") {
          try {
            io = new IntersectionObserver(
              () => {
                scheduleMobileSync();
              },
              { root: scroller, threshold: [0.15, 0.45, 0.75] }
            );
            pageEls.forEach((el) => io?.observe(el));
          } catch {}
        }

        const goToMobile = (target: string | number, opts?: { immediate?: boolean }) => {
          const idx =
            typeof target === "number"
              ? Math.max(0, Math.min(V5_TOTAL_PAGES - 1, target))
              : V5_PAGES.findIndex((p) => p.id === target);
          if (idx < 0 || !scroller) return;
          const el = ensurePageEls()[idx];
          if (!el) return;
          const destTop = Math.round(
            scroller.scrollTop + el.getBoundingClientRect().top - scroller.getBoundingClientRect().top
          );
          scroller.scrollTo({
            top: destTop,
            behavior: opts?.immediate ? "auto" : "smooth",
          });
          emitState(idx, {
            isMobile: true,
            scroller: scrollerLabel,
            reducedMotion: mqReduced.matches,
            motionOverride,
            force: true,
          });
          syncDivTouchListener?.();
        };

        window.__v5GoTo = goToMobile;
        window.__v5GetState = () => ({
          index: activeIndexRef.current,
          id: V5_PAGES[activeIndexRef.current]?.id ?? "hero",
          num: V5_PAGES[activeIndexRef.current]?.num ?? "01",
          label: V5_PAGES[activeIndexRef.current]?.label ?? "OSMIS",
          step: window.__v5StepRegistry?.[V5_PAGES[activeIndexRef.current]?.id]?.getStep() ?? 0,
          maxStep: window.__v5StepRegistry?.[V5_PAGES[activeIndexRef.current]?.id]?.getMaxStep() ?? 0,
          total: V5_TOTAL_PAGES,
          topPx: pageEls[activeIndexRef.current]?.getBoundingClientRect().top ?? 0,
          isMobile: true,
          scroller: scrollerLabel,
          reducedMotion: mqReduced.matches,
          motionOverride,
          lenisStatus: window.__lenis ? "active" : "disabled",
        });

        // Initial hash support on mobile
        const initialHash = window.location.hash?.slice(1);
        let initTimer: ReturnType<typeof setTimeout> | undefined;
        if (initialHash) {
          initTimer = setTimeout(() => goToMobile(initialHash, { immediate: true }), 80);
        } else {
          syncFromMobileScroll(true);
        }

        // Ignore small address-bar resizes on Android Chrome to prevent scroll-resize loops
        let lastW = window.innerWidth;
        let lastH = window.innerHeight;
        let resizeTimer: ReturnType<typeof setTimeout> | undefined;
        const onResizeMobile = () => {
          const w = window.innerWidth;
          const h = window.innerHeight;
          const isSignificant = Math.abs(w - lastW) > 10 || Math.abs(h - lastH) > 140;
          if (!isSignificant) return;
          lastW = w;
          lastH = h;
          if (resizeTimer) clearTimeout(resizeTimer);
          resizeTimer = setTimeout(() => {
            const activeEl = pageEls[activeIndexRef.current];
            if (scroller && activeEl) {
              const rectTop = activeEl.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
              if (Math.abs(rectTop) > 4) {
                scroller.scrollTo({
                  top: Math.round(scroller.scrollTop + rectTop),
                  behavior: "auto",
                });
              }
            }
            syncFromMobileScroll(false);
          }, 180);
        };
        window.addEventListener("resize", onResizeMobile, { passive: true });

        // Mobile vertical swipe inside #divisions steps sideways through the 6 divisions before snapping away.
        // Crucially, attach the passive:false touchmove listener ONLY while #divisions is the active page
        // so all other 7 pages get 100% unblocked hardware-composited scrolling!
        let divTouchStartY: number | null = null;
        let divTouchStartX: number | null = null;
        let divTouchTarget: EventTarget | null = null;
        let divTouchCanInnerUp = false;
        let divTouchCanInnerDown = false;
        let divTouchCentered = false;
        let divSwipeHandled = false;
        let divCooldownUntil = 0;

        const isDivisionsCentered = () => {
          const divPage = ensurePageEls()[DIVISIONS_IDX];
          if (!divPage || !scroller) return false;
          const r = divPage.getBoundingClientRect();
          const sr = scroller.getBoundingClientRect();
          return Math.abs(r.top - sr.top) < 28;
        };

        const onDivTouchStart = (e: TouchEvent) => {
          if (e.touches.length !== 1 || !isDivisionsCentered()) {
            divTouchStartY = null;
            divTouchCentered = false;
            return;
          }
          const t = e.touches[0];
          divTouchStartY = t.clientY;
          divTouchStartX = t.clientX;
          divTouchTarget = e.target;
          divTouchCentered = true;
          divSwipeHandled = false;
          const divPage = ensurePageEls()[DIVISIONS_IDX] ?? null;
          divTouchCanInnerDown = canInnerElementScroll(divTouchTarget, 1, divPage);
          divTouchCanInnerUp = canInnerElementScroll(divTouchTarget, -1, divPage);
        };

        const onDivTouchMove = (e: TouchEvent) => {
          if (!divTouchCentered || divTouchStartY === null || divTouchStartX === null || e.touches.length !== 1) return;
          const reg = window.__v5StepRegistry?.divisions;
          if (!reg) return;

          const t = e.touches[0];
          const dy = t.clientY - divTouchStartY;
          const dx = t.clientX - divTouchStartX;
          if (Math.abs(dx) > Math.abs(dy) * 1.1) return;
          if (Math.abs(dy) < 12) return;

          // Respect cached inner scrollable lists without running getComputedStyle during touchmove
          if (dy < 0 ? divTouchCanInnerDown : divTouchCanInnerUp) return;

          const curStep = reg.getStep();
          const maxStep = reg.getMaxStep();
          const dir: 1 | -1 = dy < 0 ? 1 : -1;
          const canStep = (dir === 1 && curStep < maxStep) || (dir === -1 && curStep > 0);
          if (!canStep) return;

          e.preventDefault();
          const now = performance.now();
          if (!divSwipeHandled && Math.abs(dy) >= 34 && now >= divCooldownUntil) {
            divSwipeHandled = true;
            divCooldownUntil = now + 380;
            reg.setStep(curStep + dir);
          }
        };

        const onDivTouchEnd = () => {
          divTouchStartY = null;
          divTouchStartX = null;
          divTouchTarget = null;
          divTouchCentered = false;
          divSwipeHandled = false;
        };

        syncDivTouchListener = () => {
          if (!scroller) return;
          const shouldBind = activeIndexRef.current === DIVISIONS_IDX;
          if (shouldBind && !divTouchBound) {
            divTouchBound = true;
            scroller.addEventListener("touchstart", onDivTouchStart, { passive: true });
            scroller.addEventListener("touchmove", onDivTouchMove, { passive: false });
            scroller.addEventListener("touchend", onDivTouchEnd, { passive: true });
            scroller.addEventListener("touchcancel", onDivTouchEnd, { passive: true });
          } else if (!shouldBind && divTouchBound) {
            divTouchBound = false;
            onDivTouchEnd();
            scroller.removeEventListener("touchstart", onDivTouchStart);
            scroller.removeEventListener("touchmove", onDivTouchMove);
            scroller.removeEventListener("touchend", onDivTouchEnd);
            scroller.removeEventListener("touchcancel", onDivTouchEnd);
          }
        };
        syncDivTouchListener();

        cleanupBranch = () => {
          if (refreshTimer) clearTimeout(refreshTimer);
          if (initTimer) clearTimeout(initTimer);
          if (resizeTimer) clearTimeout(resizeTimer);
          scroller?.removeEventListener("scroll", scheduleMobileSync);
          if (divTouchBound && scroller) {
            scroller.removeEventListener("touchstart", onDivTouchStart);
            scroller.removeEventListener("touchmove", onDivTouchMove);
            scroller.removeEventListener("touchend", onDivTouchEnd);
            scroller.removeEventListener("touchcancel", onDivTouchEnd);
          }
          io?.disconnect();
          window.removeEventListener("resize", onResizeMobile);
          if (rafRef.current) cancelAnimationFrame(rafRef.current);
          try {
            ScrollTrigger.defaults({ scroller: undefined });
          } catch {}
          root.classList.remove("v5m-active");
        };
        return;
      }

      // ─────────────────── DESKTOP PATH (Single Lenis Page Controller) ───────────────────
      root.classList.add("v5-active");
      ScrollTrigger.defaults({ scroller: undefined });

      let deskPageEls = getPageElements();
      const ensureDeskPageEls = () => {
        if (deskPageEls.length < V5_TOTAL_PAGES || !deskPageEls[0]?.isConnected) {
          deskPageEls = getPageElements();
        }
        return deskPageEls;
      };

      const getPageTop = (idx: number): number => {
        const el = ensureDeskPageEls()[idx];
        if (!el) return Math.round(idx * window.innerHeight);
        // Use bounding rect relative to current scrollY (immune to offsetParent nesting & DPR drift)
        return Math.round(window.scrollY + el.getBoundingClientRect().top);
      };

      const verifyAndSnapExact = (idx: number) => {
        const el = ensureDeskPageEls()[idx];
        if (!el) return;
        const rectTop = el.getBoundingClientRect().top;
        if (Math.abs(rectTop) > 1) {
          const exactTop = Math.round(window.scrollY + rectTop);
          if (window.__lenis) {
            window.__lenis.scrollTo(exactTop, { immediate: true });
          } else {
            window.scrollTo({ top: exactTop, behavior: "instant" as ScrollBehavior });
          }
        }
        emitState(idx, {
          isMobile: false,
          scroller: window.__lenis ? "window/Lenis" : "window",
          reducedMotion: mqReduced.matches,
          motionOverride,
        });
      };

      const goToDesktop = (
        target: string | number,
        opts?: { immediate?: boolean; step?: number }
      ) => {
        const idx =
          typeof target === "number"
            ? Math.max(0, Math.min(V5_TOTAL_PAGES - 1, target))
            : V5_PAGES.findIndex((p) => p.id === target);
        if (idx < 0) return;

        const def = V5_PAGES[idx];
        if (typeof opts?.step === "number") {
          window.__v5StepRegistry?.[def.id]?.setStep(opts.step);
        }

        const destTop = getPageTop(idx);
        activeIndexRef.current = idx;

        if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);

        if (opts?.immediate) {
          isTransitioningRef.current = false;
          if (window.__lenis) {
            window.__lenis.scrollTo(destTop, { immediate: true });
          } else {
            window.scrollTo({ top: destTop, behavior: "instant" as ScrollBehavior });
          }
          requestAnimationFrame(() => verifyAndSnapExact(idx));
          return;
        }

        isTransitioningRef.current = true;
        lockUntilRef.current = performance.now() + TRANSITION_DURATION_S * 1000 + INERTIA_COOLDOWN_MS;

        if (window.__lenis) {
          window.__lenis.scrollTo(destTop, {
            duration: TRANSITION_DURATION_S,
            easing: easePower4InOut,
            lock: true,
            force: true,
            onComplete: () => {
              isTransitioningRef.current = false;
              lockUntilRef.current = performance.now() + INERTIA_COOLDOWN_MS;
              verifyAndSnapExact(idx);
            },
          });
          // Fallback verification timer in case Lenis is recreated or skips onComplete
          verifyTimerRef.current = setTimeout(() => {
            isTransitioningRef.current = false;
            verifyAndSnapExact(idx);
          }, TRANSITION_DURATION_S * 1000 + 80);
        } else {
          window.scrollTo({ top: destTop, behavior: "smooth" });
          verifyTimerRef.current = setTimeout(() => {
            isTransitioningRef.current = false;
            verifyAndSnapExact(idx);
          }, 800);
        }

        if (window.history?.replaceState) {
          window.history.replaceState(null, "", idx === 0 ? "/" : `#${def.id}`);
        }

        emitState(idx, {
          isMobile: false,
          scroller: window.__lenis ? "window/Lenis" : "window",
          reducedMotion: mqReduced.matches,
          motionOverride,
        });
      };

      const stepOrNavigate = (dir: 1 | -1) => {
        const now = performance.now();
        if (isTransitioningRef.current || now < lockUntilRef.current) return;

        const curIdx = activeIndexRef.current;
        const curDef = V5_PAGES[curIdx];
        const reg = window.__v5StepRegistry?.[curDef.id];

        // Staged pages consume vertical scroll step-by-step before leaving page
        if (reg && curDef.staged) {
          const curStep = reg.getStep();
          const maxStep = reg.getMaxStep();
          if (dir === 1 && curStep < maxStep) {
            reg.setStep(curStep + 1);
            lockUntilRef.current = now + 260;
            emitState(curIdx, {
              isMobile: false,
              scroller: window.__lenis ? "window/Lenis" : "window",
              reducedMotion: mqReduced.matches,
              motionOverride,
            });
            return;
          }
          if (dir === -1 && curStep > 0) {
            reg.setStep(curStep - 1);
            lockUntilRef.current = now + 260;
            emitState(curIdx, {
              isMobile: false,
              scroller: window.__lenis ? "window/Lenis" : "window",
              reducedMotion: mqReduced.matches,
              motionOverride,
            });
            return;
          }
        }

        const nextIdx = curIdx + dir;
        if (nextIdx >= 0 && nextIdx < V5_TOTAL_PAGES) {
          goToDesktop(nextIdx);
        }
      };

      const onWheel = (e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) return; // allow browser zoom
        if (isInsideModal(e.target)) return;

        // Ignore horizontal-dominant wheel gestures (e.g. horizontal carousels / trackpad swipe left-right)
        const absY = Math.abs(e.deltaY);
        const absX = Math.abs(e.deltaX);
        if (absY < 4 || absY <= absX * 1.15) return;

        const curPageEl = ensureDeskPageEls()[activeIndexRef.current] ?? null;
        if (canInnerElementScroll(e.target, e.deltaY, curPageEl)) {
          return;
        }

        // Allow smooth vertical scrolling inside tall unclipped desktop pages (e.g. Gallery with 10 folders)
        if (curPageEl) {
          const rect = curPageEl.getBoundingClientRect();
          const vh = window.innerHeight || 1;
          if (rect.height > vh + 8) {
            if (e.deltaY > 0 && rect.bottom > vh + 8) {
              return;
            }
            if (e.deltaY < 0 && rect.top < -8) {
              return;
            }
          }
        }

        e.preventDefault();
        stepOrNavigate(e.deltaY > 0 ? 1 : -1);
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (isEditableTarget(e.target) || isInsideModal(e.target)) return;

        if (e.key === "PageDown" || e.key === "ArrowDown" || (e.key === " " && !e.shiftKey)) {
          e.preventDefault();
          stepOrNavigate(1);
        } else if (e.key === "PageUp" || e.key === "ArrowUp" || (e.key === " " && e.shiftKey)) {
          e.preventDefault();
          stepOrNavigate(-1);
        } else if (e.key === "Home") {
          e.preventDefault();
          goToDesktop(0);
        } else if (e.key === "End") {
          e.preventDefault();
          goToDesktop(V5_TOTAL_PAGES - 1);
        }
      };

      let lastDeskW = window.innerWidth;
      let lastDeskH = window.innerHeight;
      let resizeTimer: ReturnType<typeof setTimeout> | undefined;
      const onResizeDesktop = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (Math.abs(w - lastDeskW) <= 10 && Math.abs(h - lastDeskH) <= 140) return;
        lastDeskW = w;
        lastDeskH = h;
        deskPageEls = getPageElements();
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          ScrollTrigger.refresh();
          goToDesktop(activeIndexRef.current, { immediate: true });
        }, 140);
      };

      // rAF-throttled sync when user scrolls through tall desktop pages or via scrollbar drag
      let deskScrollTick = false;
      let deskScrollRaf = 0;
      const syncFromNativeScroll = () => {
        deskScrollTick = false;
        if (isTransitioningRef.current) return;
        const els = ensureDeskPageEls();
        if (els.length === 0) return;
        const probeY = (window.innerHeight || 1) * 0.35;
        let activeIdx = activeIndexRef.current;
        let found = false;
        for (let i = 0; i < els.length; i++) {
          const r = els[i].getBoundingClientRect();
          if (r.top <= probeY && r.bottom > probeY) {
            activeIdx = i;
            found = true;
            break;
          }
        }
        if (!found) {
          let closestDist = Infinity;
          for (let i = 0; i < els.length; i++) {
            const d = Math.abs(els[i].getBoundingClientRect().top);
            if (d < closestDist) {
              closestDist = d;
              activeIdx = i;
            }
          }
        }
        emitState(activeIdx, {
          isMobile: false,
          scroller: window.__lenis ? "window/Lenis" : "window",
          reducedMotion: mqReduced.matches,
          motionOverride,
        });
      };

      const onNativeScroll = () => {
        if (isTransitioningRef.current || deskScrollTick) return;
        deskScrollTick = true;
        deskScrollRaf = requestAnimationFrame(syncFromNativeScroll);
      };

      const onStepUpdated = () => {
        emitState(activeIndexRef.current, {
          isMobile: false,
          scroller: window.__lenis ? "window/Lenis" : "window",
          reducedMotion: mqReduced.matches,
          motionOverride,
        });
      };

      window.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("resize", onResizeDesktop, { passive: true });
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      window.addEventListener("v5:stepchange", onStepUpdated);

      window.__v5GoTo = goToDesktop;
      window.__v5GetState = () => ({
        index: activeIndexRef.current,
        id: V5_PAGES[activeIndexRef.current]?.id ?? "hero",
        num: V5_PAGES[activeIndexRef.current]?.num ?? "01",
        label: V5_PAGES[activeIndexRef.current]?.label ?? "OSMIS",
        step: window.__v5StepRegistry?.[V5_PAGES[activeIndexRef.current]?.id]?.getStep() ?? 0,
        maxStep: window.__v5StepRegistry?.[V5_PAGES[activeIndexRef.current]?.id]?.getMaxStep() ?? 0,
        total: V5_TOTAL_PAGES,
        topPx: ensureDeskPageEls()[activeIndexRef.current]?.getBoundingClientRect().top ?? 0,
        isMobile: false,
        scroller: window.__lenis ? "window/Lenis" : "window",
        reducedMotion: mqReduced.matches,
        motionOverride,
        lenisStatus: window.__lenis ? "active" : "disabled",
      });

      // Sync to initial hash or snap to page 0 cleanly (without overriding user scroll if already scrolled)
      const initialHash = window.location.hash?.slice(1);
      const initialIdx = initialHash ? V5_PAGES.findIndex((p) => p.id === initialHash) : -1;
      const initDeskTimer = setTimeout(() => {
        if (initialIdx >= 0) {
          goToDesktop(initialIdx, { immediate: true });
        } else if (window.scrollY <= 4) {
          goToDesktop(0, { immediate: true });
        } else {
          syncFromNativeScroll();
        }
      }, 60);

      cleanupBranch = () => {
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("resize", onResizeDesktop);
        window.removeEventListener("scroll", onNativeScroll);
        window.removeEventListener("v5:stepchange", onStepUpdated);
        if (deskScrollRaf) cancelAnimationFrame(deskScrollRaf);
        clearTimeout(initDeskTimer);
        if (resizeTimer) clearTimeout(resizeTimer);
        if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
        root.classList.remove("v5-active");
      };
    };

    setup();

    addV5MediaListener(mqMobile, setup);
    addV5MediaListener(mqReduced, setup);

    return () => {
      removeV5MediaListener(mqMobile, setup);
      removeV5MediaListener(mqReduced, setup);
      cleanupBranch?.();
      window.__v5GoTo = undefined;
      window.__v5GetState = undefined;
    };
  }, [isHome, emitState]);

  if (!isHome) return null;

  return (
    <>
      <V5Stage2Motion isHome={isHome} />
      <V5Stage3Motion isHome={isHome} />
      <V5Stage4Motion isHome={isHome} />
      <V5ContextMenu isHome={isHome} />
      {DEBUG_SCROLL && (
        <V5DebugOverlay
          state={debugState}
          stCount={stCount}
          dpr={metrics.dpr}
          innerHeight={metrics.innerHeight}
        />
      )}
    </>
  );
}
