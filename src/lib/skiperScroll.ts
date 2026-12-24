import gsap from "gsap";

const ARABIC_REGEX = /[\u0600-\u06FF]/;

/**
 * Applies the Skiper31 CharacterV1 3D converging animation directly to an existing heading element.
 * Characters fan horizontally (distanceFromCenter * 50) and tilt in 3D (rotateX: distanceFromCenter * 50),
 * converging smoothly into alignment with zero layout changes.
 * Arabic text is kept intact so connected script/ligatures remain unbroken.
 */
export function playCharacterV1Reveal(
  el: HTMLElement | null,
  options?: { isMobile?: boolean; duration?: number; delay?: number }
): void {
  if (!el) return;
  const isMobile = Boolean(options?.isMobile);
  const spread = isMobile ? 0.42 : 0.72;
  const duration = options?.duration ?? (isMobile ? 0.85 : 1.05);
  const delay = options?.delay ?? 0;

  // Store original plain text once so repeated transitions never double-wrap spans
  const rawText = el.dataset.v5OrigText ?? (el.textContent ?? "");
  if (!rawText.trim()) return;
  if (!el.dataset.v5OrigText) {
    el.dataset.v5OrigText = rawText;
  }

  // Keep Arabic ligatures intact (do not split Arabic characters)
  if (ARABIC_REGEX.test(rawText)) {
    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { y: isMobile ? 20 : 32, rotateX: isMobile ? 18 : 34, opacity: 0.2, force3D: true },
      { y: 0, rotateX: 0, opacity: 1, duration, delay, ease: "expo.out", force3D: true }
    );
    return;
  }

  // Split into character spans only if not already prepared for this text
  let spans = el.querySelectorAll<HTMLElement>(":scope > span[data-v5-char]");
  if (spans.length !== rawText.length) {
    const frag = document.createDocumentFragment();
    el.textContent = "";
    el.style.perspective = "500px";
    for (let i = 0; i < rawText.length; i++) {
      const ch = rawText[i];
      const span = document.createElement("span");
      span.dataset.v5Char = "1";
      span.style.display = "inline-block";
      span.style.willChange = "transform, opacity";
      if (ch === " ") {
        span.innerHTML = "&nbsp;";
        span.style.width = "0.28em";
      } else {
        span.textContent = ch;
      }
      frag.appendChild(span);
    }
    el.appendChild(frag);
    spans = el.querySelectorAll<HTMLElement>(":scope > span[data-v5-char]");
  }

  const centerIndex = (spans.length - 1) / 2;
  gsap.killTweensOf(spans);
  gsap.fromTo(
    spans,
    {
      x: (i: number) => (i - centerIndex) * 50 * spread,
      rotateX: (i: number) => (i - centerIndex) * 50 * spread,
      opacity: 0.22,
      force3D: true,
    },
    {
      x: 0,
      rotateX: 0,
      opacity: 1,
      duration,
      delay,
      ease: "expo.out",
      force3D: true,
      onComplete: () => {
        spans.forEach((s) => {
          s.style.willChange = "auto";
        });
      },
    }
  );
}

/**
 * Restores an existing heading element back to its original plain text node cleanly.
 */
export function resetCharacterV1Reveal(el: HTMLElement | null): void {
  if (!el) return;
  const spans = el.querySelectorAll<HTMLElement>(":scope > span[data-v5-char]");
  if (spans.length > 0) gsap.killTweensOf(spans);
  gsap.killTweensOf(el);
  if (el.dataset.v5OrigText !== undefined) {
    el.textContent = el.dataset.v5OrigText;
    delete el.dataset.v5OrigText;
    el.style.perspective = "";
  }
  gsap.set(el, { clearProps: "transform,opacity,willChange" });
}
