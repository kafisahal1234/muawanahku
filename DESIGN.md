---
version: 1
name: "MuawanahQu"
description: "Aplikasi operasional pesantren dan portal wali dengan identitas hijau zamrud, emas, ornamen geometris Islami, dan navigasi mobile yang akrab."
colors:
  primary: "#0B5D3B"
  primary-dark: "#08482E"
  gold: "#E2A93B"
  background: "#F1F6F3"
  surface: "#FFFFFF"
  text: "#16261D"
  muted: "#5E7266"
  border: "#E3EAE5"
  success: "#0E8F52"
  info: "#2A6FDB"
  warning: "#B7790A"
  danger: "#D23B2B"
typography:
  sans:
    fontFamily: '"Inter", "Noto Sans Arabic", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
  mono:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
rounded:
  card: "20px"
  control: "12px"
  pill: "999px"
spacing:
  app-max: "480px"
  content-gutter: "16px"
  card-gap: "12px"
components:
  button: {}
  card: {}
  navigation: {}
  announcement-card: {}
---

# MuawanahQu Design System

## Overview

### Creative North Star

The visual language is a pesantren's own noticeboard and learning journal: deep emerald surfaces, warm brass-gold details, familiar colorful module icons, and restrained Islamic geometric motifs. The interface should feel maintained by the pondok—not like a generic SaaS dashboard or an AI-generated template.

### Product context and register

- **Audience and primary job:** Ustadz/staf mengelola kegiatan pendidikan dan kesantrian; wali memantau perkembangan ananda dan menerima kabar resmi.
- **Target market(s) and evidence:** Pondok Tahfidz Modern Kampung Qur'an Al Muawanah, Metro, Lampung; grounded in repository README and existing product copy.
- **Locale(s) and language policy:** Indonesian is the default. English and Arabic are supported by the existing language setting. Arabic text uses Noto Sans Arabic with normal letter spacing.
- **Usage scene:** Mobile-first, frequently used on phones during kegiatan pondok; desktop remains supported for administrative work. The application shell currently caps at 480px and uses bottom navigation with device safe-area spacing.
- **Register:** Product UI with a warm institutional voice; not a marketing landing page.
- **Memorable signature:** Emerald header with gold geometric motif, paired with colorful icon tiles and substantial rounded information cards.
- **Restraint:** Preserve familiar navigation, existing module colors, and information density. New features must fit the established app rather than replacing it.
- **Anti-references:** Generic monochrome admin dashboards, sterile white-only redesigns, excessive gradients/blur, oversized decorative illustrations, and repeated animated effects.
- **Token ownership/runtime mapping:** This document records the existing runtime system; it does not generate CSS. Runtime ownership remains `src/theme.css`, `src/skin.css`, and the final overrides in `src/polish.css`. The effective font stack is overridden in `src/polish.css`. Keep these sources aligned when durable tokens are deliberately changed.

## Colors

The core identity is emerald and warm gold. Use `#0B5D3B` for primary actions and navigation, `#08482E` for deep green surfaces, and `#E2A93B` for emphasis and geometric details. The light canvas is `#F1F6F3`; cards remain white. Body text is `#16261D`, secondary text `#5E7266`, and dividers `#E3EAE5`. Existing semantic colors remain distinct: success `#0E8F52`, info `#2A6FDB`, warning `#B7790A`, and danger `#D23B2B`. Dark mode is implemented through `html[data-tema=gelap]` rules and must retain semantic contrast.

## Typography

The effective interface stack is Inter with Noto Sans Arabic and system fallbacks, from `src/polish.css`. Body copy is compact and readable; headings are firm but not excessively heavy. Arabic content uses Noto Sans Arabic with neutral tracking. Numeric values use tabular numerals. Do not introduce a new font family for one feature.

## Layout

The app shell is mobile-first and currently capped at 480px. Standard content gutters are 16px; cards are separated by roughly 12–14px. The home screen uses a top identity/header surface, an overlapping summary region, then a naturally scrolling content column. Bottom navigation reserves device safe-area space. Horizontal carousels must keep visible, operable scroll affordances and must not create page-wide horizontal overflow.

## Elevation & Depth

Use white cards with thin green-grey borders and restrained shadows. Emerald header surfaces may use the established layered green gradient and subtle gold motif. Avoid introducing a new elevation scale or heavy glass effects. Dark mode must preserve the same hierarchy with darker green surfaces and readable borders.

## Shapes

Cards use approximately 20px radii, controls 12–16px, and pills full rounding. Module icons remain colorful and sit in their established rounded containers. Geometric ornament is a supporting signature, not a repeated decoration on every element.

## Components

### Foundational visual states

Interactive controls retain visible focus rings, pressed states, and clear disabled styling. The existing gold focus accent is `#DDB34C`. Reduced-motion preferences are respected. New scrollable regions must remain operable by touch, keyboard, and visible scrollbar.

### Buttons and actions

Keep the existing action vocabulary and button hierarchy. Primary actions use the emerald family; gold is an accent, not a substitute for success or warning semantics. Keep touch targets around the established 44–48px range.

### Navigation and data display

Preserve the existing bottom navigation, staff menu tiles, and role-specific route access. Cards that open details must look interactive and expose the same action by keyboard. Horizontal swipe cards need a visible partial next card and a separate “Lihat semua” path.

### Forms and overlays

Reuse the existing `Sheet`, `Card`, `Btn`, `Field`, and other shared primitives from `src/ui.js`. Do not create a second dialog/toast system for a new feature.

### Iconography

Use the existing icon registry and module icon palette in `src/ikon.js` and `src/ui.js`. Keep icons paired with labels where meaning is not universal.

### Motion

Motion is short and functional: pressed feedback and navigation transitions only. Respect `prefers-reduced-motion`; avoid ambient motion in informational cards.

### Content and data visualization

Use natural Indonesian and the pondok's terminology (santri, ustadz/ustadzah, tasmi', ziyadah, murojaah, milad). Kabar bersama must represent verified milestones or official information—not every routine database write. Dates and times use the existing helpers in `src/logic.js`.

### Kabar Pondok and editorial posters

- Kabar Pondok is an in-app editorial feed below the Beranda Menu, with horizontally scrollable category filters and story cards.
- The article view is a full-screen reading surface: category and publication date, strong headline, source identity, large hero artwork, caption, readable body, structured achievement facts, and optional external link.
- Tasmi' artwork may use the pondok's supplied turquoise/cyan poster language (#078D9A, #63C6CF, #BCE9E8) with gold framing, Arabic praise line, the two foundation/pondok identities, a prominent student portrait, and a name ribbon. This is a campaign-specific poster palette, not a replacement for the app's emerald-and-gold navigation system.
- Generated poster artwork must use the subject's existing profile photo and verified event fields. Never hard-code a sample student's name, photo, juz, or achievement into the reusable template.
- Category filters currently represent real sources only: Milad (today only), Tasmi'/completed juz (passed Tasmi' records), and official pondok announcements. Do not show empty or invented categories as populated content.
- Public news is retained in its original source records and browsed in an archive; the Beranda carousel stays limited to the latest eight items and archive rows are paginated to avoid excessive DOM rendering.
- Routine ziyadah, murojaah, manzil, attendance, and individual coaching records are not public Kabar Pondok stories.

## Do's and Don'ts

- **Do:** Preserve the emerald-and-gold identity, existing colorful icons, and familiar navigation.
- **Do:** Reuse the existing data store, role-aware session, profile photos, and shared UI primitives.
- **Don't:** Put new news banners above the home Menu; the summary/header remains the only top summary surface.
- **Don't:** Turn every setoran or routine activity into a public Kabar Pondok card.
- **Don't:** Replace established components or rename the product as part of a feature-only change.
