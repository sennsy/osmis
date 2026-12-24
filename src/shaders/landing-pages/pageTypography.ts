"use client";

import { useMemo } from "react";

export type PageTypographyProps = {
  headingFont?: string;
  bodyFont?: string;
  headingWeight?: string;
  bodyWeight?: string;
  primaryColor?: string;
  headingSize?: number;
  bodySize?: number;
  headingLetterSpacing?: number;
};

export type TypographyRecipe = {
  headingVar?: string;
  bodyVar?: string;
  accentVar?: string;
  headingSelector?: string;
  bodySelector?: string;
};

export type LandingPageCustomization = {
  cssText: string;
  vars: Record<string, string>;
};

const FONT_STACKS: Record<string, string> = {
  "iowan-old-style": '"Iowan Old Style", "Baskerville", "Playfair Display", Georgia, serif',
  inter: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
  playfair: '"Playfair Display", Georgia, serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
};

const STYLE_ID = "threeui-page-customization";

export function splitTypographyProps<T extends PageTypographyProps>(
  props: T
): [PageTypographyProps, Omit<T, keyof PageTypographyProps>] {
  const {
    headingFont,
    bodyFont,
    headingWeight,
    bodyWeight,
    primaryColor,
    headingSize,
    bodySize,
    headingLetterSpacing,
    ...rest
  } = props;
  return [
    {
      headingFont,
      bodyFont,
      headingWeight,
      bodyWeight,
      primaryColor,
      headingSize,
      bodySize,
      headingLetterSpacing,
    },
    rest,
  ];
}

export function usePageTypography(
  recipe: TypographyRecipe,
  type: PageTypographyProps
): LandingPageCustomization {
  return useMemo(() => {
    const vars: Record<string, string> = {};
    const rules: string[] = [];

    if (type.headingFont) {
      const stack = FONT_STACKS[type.headingFont] || type.headingFont;
      vars[recipe.headingVar || "--serif"] = stack;
    }
    if (type.bodyFont) {
      const stack = FONT_STACKS[type.bodyFont] || type.bodyFont;
      vars[recipe.bodyVar || "--mono"] = stack;
    }
    if (type.primaryColor) {
      vars[recipe.accentVar || "--accent"] = type.primaryColor;
    }

    const rootDecls = Object.entries(vars)
      .map(([k, v]) => `${k}: ${v} !important;`)
      .join(" ");
    if (rootDecls) {
      rules.push(`:root { ${rootDecls} }`);
    }

    if (recipe.headingSelector) {
      const hd: string[] = [];
      if (type.headingWeight) hd.push(`font-weight: ${type.headingWeight} !important;`);
      if (typeof type.headingSize === "number") {
        hd.push(`font-size: clamp(1.7rem, 3vw, ${type.headingSize}px) !important;`);
      }
      if (typeof type.headingLetterSpacing === "number") {
        hd.push(`letter-spacing: ${type.headingLetterSpacing}em !important;`);
      }
      if (hd.length) {
        rules.push(`${recipe.headingSelector} { ${hd.join(" ")} }`);
      }
    }

    if (recipe.bodySelector) {
      const bd: string[] = [];
      if (type.bodyWeight) bd.push(`font-weight: ${type.bodyWeight} !important;`);
      if (typeof type.bodySize === "number") bd.push(`font-size: ${type.bodySize}px !important;`);
      if (bd.length) {
        rules.push(`${recipe.bodySelector} { ${bd.join(" ")} }`);
      }
    }

    return {
      cssText: rules.join("\n"),
      vars,
    };
  }, [
    recipe.accentVar,
    recipe.bodySelector,
    recipe.bodyVar,
    recipe.headingSelector,
    recipe.headingVar,
    type.bodyFont,
    type.bodySize,
    type.bodyWeight,
    type.headingFont,
    type.headingLetterSpacing,
    type.headingSize,
    type.headingWeight,
    type.primaryColor,
  ]);
}

export function applyPageCustomization(
  frame: HTMLIFrameElement | null,
  customization?: LandingPageCustomization
) {
  if (!frame || !customization) return;
  try {
    const doc = frame.contentDocument;
    if (!doc?.head) return;
    let styleEl = doc.getElementById(STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = doc.createElement("style");
      styleEl.id = STYLE_ID;
      doc.head.appendChild(styleEl);
    }
    styleEl.textContent = customization.cssText;
  } catch {
    // Ignore cross-origin restrictions
  }
}

export function postPageCustomization(
  frame: HTMLIFrameElement | null,
  customization?: LandingPageCustomization
) {
  if (!frame?.contentWindow || !customization) return;
  try {
    frame.contentWindow.postMessage(
      { type: "threeui:customization", payload: customization },
      "*"
    );
  } catch {
    // Ignore messaging errors before frame is ready
  }
}
