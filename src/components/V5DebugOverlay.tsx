"use client";

import React from "react";
import { DEBUG_SCROLL, type V5PageChangeDetail } from "../lib/v5-config";

interface V5DebugOverlayProps {
  state: V5PageChangeDetail;
  stCount: number;
  dpr: number;
  innerHeight: number;
}

export default function V5DebugOverlay({
  state,
  stCount,
  dpr,
  innerHeight,
}: V5DebugOverlayProps) {
  if (!DEBUG_SCROLL) return null;

  const topOk = Math.abs(state.topPx) <= 1;
  const pageText = `${state.num} / ${String(state.total).padStart(2, "0")} (${state.id})`;
  const stepText = state.maxStep > 0 ? ` step ${state.step + 1}/${state.maxStep + 1}` : "";

  return (
    <div
      className="v5-debug-overlay"
      aria-hidden="true"
      data-v5-debug="true"
    >
      <div style={{ color: "#ffe600", fontWeight: 700, marginBottom: 2 }}>
        V5 SCROLL DEBUG
      </div>
      <div>isMobile: {String(state.isMobile)}</div>
      <div>
        reducedMotion: {String(state.reducedMotion)}
        {state.motionOverride ? " (?motion=1)" : ""}
      </div>
      <div>scroller: {state.scroller}</div>
      <div>
        page: {pageText}
        {stepText}
      </div>
      <div style={{ color: topOk ? "#00ff88" : "#ff9f43" }}>
        top: {state.topPx.toFixed(1)}px {topOk ? "(OK ±1)" : "(DRIFT)"}
      </div>
      <div>
        dpr: {dpr.toFixed(2)} | innerH: {innerHeight}px
      </div>
      <div>ScrollTriggers: {stCount}</div>
      <div>Lenis: {state.lenisStatus}</div>
    </div>
  );
}
