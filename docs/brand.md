# Zephyra Brand Guide

Zephyra Design System v1.0. This page is the reference for anyone choosing colours, type or logo placement for Zephyra. Token wiring for engineers lives in `Frontend/Claude.md` (§2 design tokens) and in `Frontend/src/assets/styles/index.css`.

> **Status.** The values below are the approved brand spec (2026-12-17). Contrast ratios were computed by hand from WCAG relative luminance, and the colour-vision-deficiency (CVD) validator has not been run on the palette. Spot-check any ratio before you rely on it for a compliance claim.

---

## 1. Name

**Zephyra** comes from *zephyr*, the west wind: a calm, clear, steady breeze. The brand aims for the same feel. It should be cool, clear and unhurried, with no visual noise.

- Write the product name as **Zephyra**, with a capital Z, in running text.
- The wordmark is lowercase **`zephyra`**. Use it only as the logo artwork and never type it as text.

---

## 2. Colour

### 2.1 Primary: Westwind teal

`400` is the anchor. Use it for fills, dots, spinners, borders and the `--accent` token.

| Step | Hex | Typical role |
| --- | --- | --- |
| 50 | `#EEF9FA` | tint surfaces |
| 100 | `#95D4DD` | dark-mode hover text |
| 200 | `#62BDC9` | dark-mode accent text, active navigation |
| 300 | `#3AA8B5` | dark-mode accent icon |
| **400** | **`#1A97A5`** | **anchor**: fills, dots, spinner, borders |
| 500 | `#0E8191` | solid button fill (light and dark), light-mode accent icon |
| 600 | `#0B6C7A` | light-mode accent text, gradient start |
| 700 | `#095663` | light-mode hover text |
| 800 | `#07414C` | |
| 900 | `#052E36` | |
| 950 | `#031E24` | |

> **Correction.** The spec 2.1 hand-computed value "ink on `#3AA8B5` = 6.40" is really 6.18 (WCAG relative luminance). Text on the `#1A97A5` anchor is ink `#171A20` at 4.99:1; white there is only 3.49:1 and fails AA, so `--on-accent-text` is solved per palette (`pickOnFillText`) to stay at or above 4.5:1.

### 2.2 Secondary: Orchid

`400` is the anchor. Use it for the accent button, secondary text in light mode and the gradient end.

| Step | Hex | Typical role |
| --- | --- | --- |
| 50 | `#F8F0FB` | tint |
| 100 | `#C07FD6` | |
| 200 | `#A458C0` | |
| 300 | `#8532A3` | |
| **400** | **`#701E89`** | **anchor**: light secondary text, accent button, gradient end |
| 500 | `#4E1465` | |
| 600 | `#401054` | |
| 700 | `#330C43` | |
| 800 / 900 / 950 | `#260932` / `#19061F` / `#0F0313` | fillers only, never paired with text |

Dark mode uses two extra Orchid values. The accent button is `#943CB3` and Orchid text is `#D29AE6`.

### 2.3 Accent families

| Family | Anchor (400) | Text on light surfaces | Text on dark surfaces | Text on the fill |
| --- | --- | --- | --- | --- |
| Blue (also *info*) | `#5C9FF3` | `#1F6FC4` | `#8CC0F5` | `#171A20` |
| Turquoise (jade) | `#30C79D` | `#12735A` | `#30C79D` | `#171A20` |
| Yellow (citron) | `#C2C640` | `#6B6E12` | `#C2C640` | `#171A20` |

Jade sits close in hue to the *success* green. A status must never rely on colour alone, so always pair it with an icon and a label.

### 2.4 Neutrals (grey)

| 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `#F7F9FC` | `#EDF0F4` | `#D9DDE3` | `#C5CAD1` | `#A7AAB0` | `#75787E` | `#5D6066` | `#45484E` | `#2D3036` | `#171A20` | `#0A0D13` |

### 2.5 Surfaces, text and borders

| Role | Light | Dark |
| --- | --- | --- |
| Surface 0 (page) | `#FFFFFF` | `#0B1016` |
| Surface 1 | `#F8FAFB` | `#111821` |
| Surface 2 | `#F3F5F8` | `#18212C` |
| Surface 3 | `#EDF0F4` | `#202B38` |
| Surface 4 (raised) | `#FFFFFF` | `#283545` |
| Text, primary | `#171A20` | `#E8EEF4` |
| Text, secondary | `#45484E` | `#B4C0CC` |
| Text, muted | `#5E6A77` | `#95A2B1` |
| Border | `#D9DDE3` | `#2A3542` |

### 2.6 Semantic colours

These are unchanged from the previous design system.

| Meaning | Fill |
| --- | --- |
| Success | `#32cb70` |
| Warning | `#ffd600` |
| Danger | `#d82822` |
| Info | `#5C9FF3` (the new blue) |

---

## 3. Colour rules

1. **Accent text must reach 4.5:1** against the surface it sits on.
   - Light mode: use primary `600` (`#0B6C7A`) for teal text and secondary `400` (`#701E89`) for Orchid text.
   - Dark mode: use primary `200` (`#62BDC9`) and Orchid `#D29AE6`.
2. **Never use the 400 anchors as body text on dark surfaces.** Primary `400` and secondary `400` are for fills, borders and icons.
3. **The focus ring is neutral ink, never a brand colour.** It is `#171A20` in light mode and `#D9DDE3` in dark mode, drawn as a 2px ring with a 2px surface-coloured gap.
4. **Do not place form inputs on dark Surface 4.** The dark field border reaches only 2.77:1 there, which is below the 3:1 minimum for UI edges. Use Surfaces 2 or 3 for forms.
5. **The brand gradient** runs from `#0B6C7A` to `#701E89`, with white text on top.

---

## 4. Typography

| Use | Typeface | Licence |
| --- | --- | --- |
| Interface and headings | **Inter** (variable) | SIL Open Font License 1.1 |
| Code, request IDs, keyboard keys | **JetBrains Mono** (variable) | SIL Open Font License 1.1 |

Both fonts are self-hosted, so pages do not load fonts from a third-party server.

**Weights.** 400 for body text. 500 for UI labels, buttons and tabs. 600 for headings and the wordmark. 700 only for hero text and stat numbers.

| Token | Size / line height (px) | Tracking | Use |
| --- | --- | --- | --- |
| xs | 12 / 16 | +0.01em | captions, badges |
| sm | 14 / 20 | 0 | dense UI, tables (default for app chrome) |
| base | 16 / 24 | 0 | body |
| lg | 18 / 28 | -0.005em | lead paragraph |
| xl | 20 / 28 | -0.01em | H4 |
| 2xl | 24 / 32 | -0.015em | H3 |
| 3xl | 30 / 36 | -0.02em | H2 |
| 4xl | 36 / 40 | -0.02em | H1 |
| 5xl | 48 / 52 | -0.025em | hero, stat |

Use tabular figures only in tables and chart axes.

---

## 5. Logo

### 5.1 Concept

The mark is a serpentine Z drawn as two round-capped strokes, plus two short "draft" dashes. It has no swirls, clouds or leaves.

- **Top stroke:** a horizontal bar that turns through a 38 px radius into a 45 degree diagonal.
- **Second stroke:** a 45 degree diagonal that turns into the bottom bar. The two diagonals are parallel and do not touch.
- **Dashes:** one trailing off the start of the top bar, one off the end of the bottom bar.
- **Gradient:** `#0B6C7A` to `#701E89` on light backgrounds, `#62BDC9` to `#D29AE6` on dark, running corner to corner of the mark.

Reference geometry (px, in the 362..607 by 160..383 space the artwork is drawn in; all caps and joins are round):

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="337 137 283 283">
  <defs>
    <linearGradient id="zph-g" x1="362" y1="160" x2="607" y2="383" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0B6C7A"/><stop offset="1" stop-color="#701E89"/>
    </linearGradient>
  </defs>
  <g fill="none" stroke="url(#zph-g)" stroke-linecap="round" stroke-linejoin="round">
    <path d="M423.5 171.5H542.3A38.2 38.2 0 0 1 569.3 236.7L496 310" stroke-width="23"/>
    <path d="M480.5 225.5L399.8 306.3A38.5 38.5 0 0 0 427 372H545.5" stroke-width="23"/>
    <path d="M367.5 171.5H393.5" stroke-width="11"/>
    <path d="M576.5 372H601.5" stroke-width="11"/>
  </g>
</svg>
```

Stroke widths are 23 for the two strokes and 11 for the dashes. The shipped files live in `Frontend/src/assets/zephyra/` and `Frontend/public/`.

### 5.2 Lockup

- **Wordmark:** lowercase `zephyra`, set in Inter SemiBold (600) with -0.02em tracking and outlined to paths.
- **Wordmark ink:** `#171A20` on light backgrounds and `#E8EEF4` on dark backgrounds.
- **Placement:** the mark sits to the left of the wordmark.
- **Gap** between mark and wordmark: 0.5 × the mark height.

### 5.3 Clear space and minimum sizes

- **Clear space:** keep 0.3 × the mark height empty on all sides. No text, edges or other graphics may enter it.
- **Minimum sizes:**
  - Mark alone: 24px. Below that (16 to 32px), use the favicon mark.
  - Full lockup: 96px wide on screen, 24mm in print.
- **Lockup artwork:** the lockup files are 1229 x 357 (3.44:1) and already include the clear space, so a lockup sized to a given height shows a smaller mark than the bare symbol at that height.
- **Favicon and other very small sizes:** drop both draft dashes, thicken the stroke to 31 and keep only the Z.

### 5.4 Variants

| Variant | Use |
| --- | --- |
| `light` | gradient mark plus ink wordmark, for light backgrounds |
| `dark` | light gradient mark (`#62BDC9` to `#D29AE6`) plus light wordmark, for dark backgrounds |
| `white` | all white, for use on the brand gradient or photography |
| `chrome` | swaps between light and dark automatically inside the app chrome |

**Recommended practice** (general logo hygiene, not part of the approved spec):
- do not recolour the mark outside these variants
- stretch, rotate or add effects to the logo
- set the wordmark in live text instead of the outlined artwork
- place the logo on a busy background without the `white` variant

---

## 6. Email

Email clients are limited, so emails follow a stricter set of rules.

- **Inline hex colours only.** Do not use gradients, because Outlook drops them.
- **Logo:** use PNG only, because major clients do not support SVG. Supply the artwork at 2× (300 × 90) for a 150 × 45 slot, with separate light and dark versions.
- **Font stack:** `Inter, 'Segoe UI', Arial, Helvetica, sans-serif`. Do not use web fonts.
- **Footer** reads **Zephyra**.

| Role | Light | Dark |
| --- | --- | --- |
| Page | `#F8FAFB` | `#0B1016` |
| Card | `#FFFFFF` | `#111821` |
| Sub-panel / note / footer | `#F3F5F8` | `#18212C` |
| Divider | `#EDF0F4` | `#2A3542` |
| Heading | `#171A20` | `#E8EEF4` |
| Body | `#45484E` | `#B4C0CC` |
| Muted | `#5E6A77` | `#95A2B1` |
| Top bar (4px) | `#0B6C7A` | `#0B6C7A` |
| Link | `#0B6C7A` | `#62BDC9` |
| Pill | bg `#E6F4F6`, border `#95D4DD`, text `#095663` | bg `#0A2E35`, border `#1F5D66`, text `#62BDC9` |

---

## 7. Open items

These points are still awaiting a decision or a check. Until they are resolved, treat the related values as provisional.

- **Contrast and CVD checks.** All contrast ratios in this guide were hand-computed, and the CVD validator has not been run. The 50–950 filler steps for blue, jade and citron are not defined yet. Orchid 800–950 and the dark email pill background are estimates.
- **Chart colours.** The categorical chart palette is adopted from a reference set, and its second slot is an orange (`#f47230`). Whether that is acceptable for Zephyra still needs a decision.
- **Light field border.** The light-mode field border (`#C5CAD1`) is a deliberate soft choice at about 1.6:1 against white, below the 3:1 WCAG guideline for UI edges. A stricter alternative is `#8592A0`. The owner decides.
