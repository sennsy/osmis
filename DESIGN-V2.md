# OSMIS v2 — Modern Editorial Warm (`DESIGN-V2.md`)

Design direction adapted from the local reference library (`.agents/design-md/anthropic/DESIGN.md`, `.agents/skills/mengto/web-design/clean-minimal-beige-light-mode/`, `.agents/skills/mengto/web-design/light-mode-paper-technical/`) and tailored for **OSMIS — Organisasi Ma'had Imam Syafi'i**.

## Core Principle
Quiet, warm, editorial authority — replacing overlapping glass/neon/blueprint effects with generous ivory paper space, crisp 1px hairlines, restrained emerald signals, and real photography.

## Color Tokens

### Light Mode (Default — Warm Ivory Paper)
- Canvas: `#faf9f5`
- Surface Card (Oat): `#f5f4ed`
- Surface Strong (Stone Control): `#e8e6dc`
- Hairline: `#dedcd1`
- Hairline Strong: `#c2c0b6`
- Ink Primary: `#141413`
- Ink Muted: `#5e5d59`
- Ink Subtle: `#87867f`
- Accent Emerald (OSMIS Heritage): `#2e5942` (hover `#1f3f2f`)
- Accent Soft Tint: `rgba(46, 89, 66, 0.08)`
- Accent Gold (Period/Index marker only): `#a8761c`
- Contrast Band (Footer): `#141413` with `#faf9f5` ink and `#32322f` hairlines

### Dark Mode (Optional — Matte Charcoal Emerald)
- Canvas: `#131311`
- Surface Card: `#1b1b18`
- Surface Strong: `#262622`
- Hairline: `#2f2f2a`
- Ink Primary: `#f5f4ed`
- Ink Muted: `#a6a49c`
- Accent Emerald: `#5ab584`

## Typography
- **Display Lead + Serif Flow**: `Inter` (600–700) running smoothly into `Playfair Display` (400–500)
- **Body**: `Inter` (400–500), comfortable `1.65` line height
- **Index / Metadata**: `JetBrains Mono` (`11px–12px`, `tabular-nums`, letter-spacing `0.06em`)
- **Arabic / RTL**: `Amiri`

## Rules
- Zero blueprint background grid, zero neon glow, zero particle cursor.
- One subtle shadow layer only on elevated overlays (modals/drawers).
- Prefer hairline borders (`1px solid var(--v2-line)`) and tonal shifts between `#faf9f5`, `#f5f4ed`, and `#e8e6dc`.
- Always respect `prefers-reduced-motion`.
