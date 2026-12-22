export const BRUTAL = 0.6;
export const BRUTAL_MOBILE = 0.45;
export const DEBUG_SCROLL = false;

export const MOBILE_QUERY = "(pointer: coarse), (max-width: 767px)";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export interface V5PageDef {
  id: string;
  num: string;
  label: string;
  /** Optional nav item index matching Navbar.tsx (history=0, organization=1, divisions=2, gallery=3, features=4). */
  navIndex?: number;
  /** Whether this page has internal staged steps on desktop (Visi&Misi, Perjalanan, Divisi). */
  staged?: boolean;
}

export const V5_PAGES: V5PageDef[] = [
  { id: "hero", num: "01", label: "OSMIS" },
  { id: "introduction", num: "02", label: "VISI & MISI", staged: true },
  { id: "history", num: "03", label: "PERJALANAN", navIndex: 0, staged: true },
  { id: "organization", num: "04", label: "PENGURUS", navIndex: 1 },
  { id: "divisions", num: "05", label: "DIVISI", navIndex: 2, staged: true },
  { id: "gallery", num: "06", label: "GALERI", navIndex: 3 },
  { id: "features", num: "07", label: "FITUR", navIndex: 4 },
  { id: "footer", num: "08", label: "FOOTER" },
];

export const V5_TOTAL_PAGES = V5_PAGES.length;

export function hasMotionOverride(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("motion") === "1";
  } catch {
    return false;
  }
}

export function isV5ReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (hasMotionOverride()) return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function isV5Mobile(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(MOBILE_QUERY).matches;
}

export function addV5MediaListener(
  mq: MediaQueryList,
  listener: () => void
): void {
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", listener);
  } else if (typeof (mq as MediaQueryList & { addListener?: (cb: () => void) => void }).addListener === "function") {
    (mq as MediaQueryList & { addListener: (cb: () => void) => void }).addListener(listener);
  }
}

export function removeV5MediaListener(
  mq: MediaQueryList,
  listener: () => void
): void {
  if (typeof mq.removeEventListener === "function") {
    mq.removeEventListener("change", listener);
  } else if (typeof (mq as MediaQueryList & { removeListener?: (cb: () => void) => void }).removeListener === "function") {
    (mq as MediaQueryList & { removeListener: (cb: () => void) => void }).removeListener(listener);
  }
}

export interface V5PageChangeDetail {
  index: number;
  id: string;
  num: string;
  label: string;
  step: number;
  maxStep: number;
  total: number;
  topPx: number;
  isMobile: boolean;
  scroller: string;
  reducedMotion: boolean;
  motionOverride: boolean;
  lenisStatus: string;
}

export interface V5StepCommandDetail {
  id: string;
  step: number;
  totalSteps: number;
}

declare global {
  interface Window {
    __v5GoTo?: (target: string | number, opts?: { immediate?: boolean; step?: number }) => void;
    __v5GetState?: () => V5PageChangeDetail;
    __v5StepRegistry?: Record<
      string,
      {
        getStep: () => number;
        getMaxStep: () => number;
        setStep: (next: number) => void;
      }
    >;
  }
}
