"use client";

import React from "react";
import { V5_PAGES, V5_TOTAL_PAGES } from "../lib/v5-config";

interface V5PageIndicatorProps {
  activeIndex: number;
  isMobile: boolean;
  onJump: (index: number) => void;
}

export default function V5PageIndicator({
  activeIndex,
  isMobile,
  onJump,
}: V5PageIndicatorProps) {
  const active = V5_PAGES[activeIndex] ?? V5_PAGES[0];
  const counterText = `${active.num} / ${String(V5_TOTAL_PAGES).padStart(2, "0")}`;

  if (isMobile) {
    return (
      <nav
        className="v5m-indicator"
        aria-label="Indikator halaman"
      >
        <span className="v5m-indicator-counter" aria-live="polite">
          {counterText}
        </span>
        <div className="v5m-indicator-dots">
          {V5_PAGES.map((page, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={page.id}
                type="button"
                className="v5m-indicator-dot"
                aria-label={`Halaman ${page.num}: ${page.label}`}
                aria-current={isActive ? "location" : undefined}
                title={`${page.num} — ${page.label}`}
                onClick={() => onJump(idx)}
              >
                <span className="v5m-indicator-dot-bar" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav
      className="v5-indicator"
      aria-label="Indikator halaman"
    >
      <span className="v5-indicator-counter" aria-live="polite">
        {counterText}
      </span>
      <span className="v5-indicator-label" aria-hidden="true">
        {active.label}
      </span>
      <div className="v5-indicator-dots">
        {V5_PAGES.map((page, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={page.id}
              type="button"
              className="v5-indicator-dot"
              aria-label={`Halaman ${page.num}: ${page.label}`}
              aria-current={isActive ? "location" : undefined}
              title={`${page.num} — ${page.label}`}
              onClick={() => onJump(idx)}
            >
              <span className="v5-indicator-dot-bar" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
