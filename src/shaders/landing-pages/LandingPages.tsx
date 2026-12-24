"use client";

import {
  splitTypographyProps,
  usePageTypography,
  type PageTypographyProps,
  type TypographyRecipe,
} from "./pageTypography";
import { LandingPageFrame, type LandingPageProps } from "./LandingPageFrame";

export { LandingPageFrame, applyBackgroundPresentation } from "./LandingPageFrame";
export type { LandingPageFrameProps, LandingPageProps } from "./LandingPageFrame";
export type { PageTypographyProps } from "./pageTypography";

export const COMPLETE_SHELF_TYPOGRAPHY: TypographyRecipe = {
  headingVar: "--serif",
  bodyVar: "--mono",
  accentVar: "--accent",
  headingSelector: ".selection__title, .detail-title",
  bodySelector: ".microcopy, .editorial-identity span, .editorial-index span",
};

export function CompleteShelfLandingPage(
  props: LandingPageProps & PageTypographyProps & { sourceUrl?: string; title?: string }
) {
  const [type, frame] = splitTypographyProps(props);
  const {
    sourceUrl = "/landing-pages/complete-shelf-v2.html",
    title = "Perjalanan OSMIS — Arsip Kepengurusan",
    ...restFrame
  } = frame;
  const customization = usePageTypography(COMPLETE_SHELF_TYPOGRAPHY, type);

  return (
    <LandingPageFrame
      {...restFrame}
      customization={customization}
      title={title}
      sourceUrl={sourceUrl}
    />
  );
}
