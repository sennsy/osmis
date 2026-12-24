"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { cn } from "../../lib/utils";
import { MOBILE_QUERY } from "../../lib/v5-config";
import { useLanguage } from "../LanguageProvider";
import styles from "./skiper-scroll-effect.module.css";

type CharacterProps = {
  char: string;
  index: number;
  centerIndex: number;
  scrollYProgress: MotionValue<number>;
  spread?: number;
  accent?: boolean;
};

const OSMIS_DIVISION_ICONS = [
  { src: "/amn.png?v=2", alt: "Keamanan" },
  { src: "/ibadah.png?v=2", alt: "Ibadah" },
  { src: "/kebersihan-olahraga.png?v=2", alt: "Kebersihan & Olahraga" },
  { src: "/kesehatan-dapur.png?v=2", alt: "Dapur & Kesehatan" },
  { src: "/bahasa.png?v=2", alt: "Bahasa" },
  { src: "/sarpras.png?v=2", alt: "Sarana & Prasarana" },
];

const handleIconError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  const step = img.dataset.fb || "0";
  if (step === "0" && img.src.includes("?")) {
    img.dataset.fb = "1";
    img.src = img.src.split("?")[0];
  } else if (step !== "2") {
    img.dataset.fb = "2";
    img.src = "/logo_utama.png";
  }
};

const CharacterV1 = ({
  char,
  index,
  centerIndex,
  scrollYProgress,
  spread = 1,
  accent = false,
}: CharacterProps) => {
  const isSpace = char === " ";
  const distanceFromCenter = index - centerIndex;

  const x = useTransform(scrollYProgress, [0.05, 0.52], [distanceFromCenter * 50 * spread, 0]);
  const rotateX = useTransform(scrollYProgress, [0.05, 0.52], [distanceFromCenter * 48 * spread, 0]);
  const opacity = useTransform(scrollYProgress, [0.0, 0.25], [0.25, 1]);

  return (
    <motion.span
      className={cn(styles.char, accent && styles.charAccent, isSpace && styles.charSpace)}
      style={{ x, rotateX, opacity }}
    >
      {isSpace ? "\u00A0" : char}
    </motion.span>
  );
};

const CharacterV2 = ({
  char,
  index,
  centerIndex,
  scrollYProgress,
  spread = 1,
}: CharacterProps) => {
  const distanceFromCenter = index - centerIndex;

  const x = useTransform(scrollYProgress, [0.05, 0.52], [distanceFromCenter * 50 * spread, 0]);
  const scale = useTransform(scrollYProgress, [0.05, 0.52], [0.75, 1]);
  const y = useTransform(scrollYProgress, [0.05, 0.52], [Math.abs(distanceFromCenter) * 50 * spread, 0]);
  const opacity = useTransform(scrollYProgress, [0.0, 0.25], [0.35, 1]);

  return (
    <motion.img
      src={char}
      alt={OSMIS_DIVISION_ICONS[index]?.alt ?? "Logo Divisi OSMIS"}
      width={72}
      height={72}
      loading="eager"
      decoding="async"
      draggable={false}
      onError={handleIconError}
      className={styles.iconItem}
      style={{ x, scale, y, opacity, transformOrigin: "center" }}
    />
  );
};

const CharacterV3 = ({
  char,
  index,
  centerIndex,
  scrollYProgress,
  spread = 1,
}: CharacterProps) => {
  const distanceFromCenter = index - centerIndex;

  const x = useTransform(scrollYProgress, [0.05, 0.52], [distanceFromCenter * 90 * spread, 0]);
  const rotate = useTransform(scrollYProgress, [0.05, 0.52], [distanceFromCenter * 50 * spread, 0]);
  const y = useTransform(scrollYProgress, [0.05, 0.52], [-Math.abs(distanceFromCenter) * 20 * spread, 0]);
  const scale = useTransform(scrollYProgress, [0.05, 0.52], [0.75, 1]);
  const opacity = useTransform(scrollYProgress, [0.0, 0.25], [0.35, 1]);

  return (
    <motion.img
      src={char}
      alt={OSMIS_DIVISION_ICONS[index]?.alt ?? "Logo Divisi OSMIS"}
      width={72}
      height={72}
      loading="eager"
      decoding="async"
      draggable={false}
      onError={handleIconError}
      className={styles.iconItem}
      style={{ x, rotate, y, scale, opacity, transformOrigin: "center" }}
    />
  );
};

const Bracket = ({ className }: { className?: string }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 27 78" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M26.52 77.21h-5.75c-6.83 0-12.38-5.56-12.38-12.38V48.38C8.39 43.76 4.63 40 .01 40v-4c4.62 0 8.38-3.76 8.38-8.38V12.4C8.38 5.56 13.94 0 20.77 0h5.75v4h-5.75c-4.62 0-8.38 3.76-8.38 8.38V27.6c0 4.34-2.25 8.17-5.64 10.38 3.39 2.21 5.64 6.04 5.64 10.38v16.45c0 4.62 3.76 8.38 8.38 8.38h5.75v4.02Z"
      />
    </svg>
  );
};

type Skiper31InnerProps = {
  isMobile: boolean;
  mobileScrollerRef?: React.RefObject<HTMLElement | null>;
};

const Skiper31Inner = ({ isMobile, mobileScrollerRef }: Skiper31InnerProps) => {
  const { language } = useLanguage();
  const prefersReduced = useReducedMotion();

  const targetRef = useRef<HTMLDivElement | null>(null);
  const targetRef2 = useRef<HTMLDivElement | null>(null);
  const targetRef3 = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    container: mobileScrollerRef,
    offset: ["start end", "end start"],
  });
  const { scrollYProgress: scrollYProgress2 } = useScroll({
    target: targetRef2,
    container: mobileScrollerRef,
    offset: ["start end", "end start"],
  });
  const { scrollYProgress: scrollYProgress3 } = useScroll({
    target: targetRef3,
    container: mobileScrollerRef,
    offset: ["start end", "end start"],
  });

  const spread = prefersReduced ? 0 : isMobile ? 0.36 : 0.92;
  const isArabic = language === "ar";

  const copy =
    language === "ar"
      ? {
          hint: "مرر لرؤية المزيد",
          headline: "اكتشف المزيد من أوسميس",
          bracket1: "الأقسام الستة لمنظمة أوسميس",
          bracket2: "متحدون للحفاظ والخدمة",
          tag1: "OSMIS 26 — 27",
          tag2: "MA'HAD IMAM SYAFI'I",
        }
      : language === "en"
        ? {
            hint: "Scroll to see more",
            headline: "see more from osmis",
            bracket1: "six core divisions of osmis",
            bracket2: "united to serve & protect",
            tag1: "OSMIS 26 — 27",
            tag2: "MA'HAD IMAM SYAFI'I",
          }
        : {
            hint: "Gulir untuk melihat lebih lanjut",
            headline: "lihat lebih dekat osmis",
            bracket1: "enam divisi penggerak osmis",
            bracket2: "bersatu menjaga & mengabdi",
            tag1: "OSMIS 26 — 27",
            tag2: "MA'HAD IMAM SYAFI'I",
          };

  const characters = copy.headline.split("");
  const centerIndex = (characters.length - 1) / 2;
  const iconCenterIndex = (OSMIS_DIVISION_ICONS.length - 1) / 2;

  const arabicScale = useTransform(scrollYProgress, [0.05, 0.52], [0.8, 1]);
  const arabicY = useTransform(scrollYProgress, [0.05, 0.52], [prefersReduced ? 0 : 48, 0]);
  const arabicOpacity = useTransform(scrollYProgress, [0.0, 0.3], [0.25, 1]);

  return (
    <section className={styles.wrapper} aria-label="Sorotan OSMIS">
      {/* Petunjuk gulir */}
      <div className={styles.hint}>
        <span className={styles.hintLabel}>{copy.hint}</span>
        <span className={styles.hintLine} aria-hidden="true" />
      </div>

      {/* Blok 1 — teks menyatu dengan efek 3D */}
      <div ref={targetRef} className={styles.stage}>
        <div className={styles.textRow}>
          {isArabic ? (
            <motion.span
              className={styles.arabicHeadline}
              style={{ scale: arabicScale, y: arabicY, opacity: arabicOpacity }}
            >
              {copy.headline}
            </motion.span>
          ) : (
            characters.map((char, index) => (
              <CharacterV1
                key={`${char}-${index}`}
                char={char}
                index={index}
                centerIndex={centerIndex}
                scrollYProgress={scrollYProgress}
                spread={spread}
                accent={index >= copy.headline.lastIndexOf(" ") + 1}
              />
            ))
          )}
        </div>
        <span className={styles.stageCaption}>{copy.tag1}</span>
      </div>

      {/* Blok 2 — 6 logo divisi OSMIS (lengkung V) */}
      <div ref={targetRef2} className={cn(styles.stage, styles.stageTight)}>
        <p className={styles.bracketCaption}>
          <Bracket className={styles.bracket} />
          <span>{copy.bracket1}</span>
          <Bracket className={cn(styles.bracket, styles.bracketFlip)} />
        </p>

        <div className={styles.iconRow}>
          {OSMIS_DIVISION_ICONS.map((icon, index) => (
            <CharacterV2
              key={`v2-${icon.src}`}
              char={icon.src}
              index={index}
              centerIndex={iconCenterIndex}
              scrollYProgress={scrollYProgress2}
              spread={spread}
            />
          ))}
        </div>
      </div>

      {/* Blok 3 — 6 logo divisi OSMIS (kipas berputar) */}
      <div ref={targetRef3} className={cn(styles.stage, styles.stageTight)}>
        <p className={styles.bracketCaption}>
          <Bracket className={styles.bracket} />
          <span>{copy.bracket2}</span>
          <Bracket className={cn(styles.bracket, styles.bracketFlip)} />
        </p>

        <div className={styles.iconRow}>
          {OSMIS_DIVISION_ICONS.map((icon, index) => (
            <CharacterV3
              key={`v3-${icon.src}`}
              char={icon.src}
              index={index}
              centerIndex={iconCenterIndex}
              scrollYProgress={scrollYProgress3}
              spread={spread}
            />
          ))}
        </div>
        <span className={styles.stageCaption}>{copy.tag2}</span>
      </div>
    </section>
  );
};

const Skiper31 = () => {
  const mobileScrollerRef = useRef<HTMLElement | null>(null);
  const [mode, setMode] = useState<"ssr" | "desktop" | "mobile">("ssr");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(MOBILE_QUERY);
    const sync = () => {
      if (mq.matches) {
        const el = document.getElementById("v5m-scroller");
        mobileScrollerRef.current = el;
        setMode(el ? "mobile" : "desktop");
      } else {
        mobileScrollerRef.current = null;
        setMode("desktop");
      }
    };
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  if (mode === "ssr") {
    return null;
  }

  return (
    <Skiper31Inner
      key={mode}
      isMobile={mode === "mobile"}
      mobileScrollerRef={mode === "mobile" ? mobileScrollerRef : undefined}
    />
  );
};

export { CharacterV1, CharacterV2, CharacterV3, Skiper31 };
export default Skiper31;
