---
name: design-resource-library
description: >-
  Curated UI, motion graphics, micro-interaction, and design-system reference
  links for TapwithDev and future design work. Activate whenever building,
  redesigning, polishing, or animating UI components (navbars, hero sections,
  buttons, bento grids, spotlight cards, counters, marquees, transitions, or
  Lottie motion graphics).
---

# Design Resource Library

Always consult these curated design and motion sources when planning, building,
or upgrading UI components, layouts, buttons, navbars, micro-interactions, and
animations. Pick patterns that fit the brand aesthetic cleanly—high restraint,
unified color palette, crisp typography, GPU-composited motion (`transform` /
`opacity`), and `prefers-reduced-motion` support.

## Saved Resource Links

1. **Uiverse — Micro-Components & CSS Effects**
   - URL: https://uiverse.io/elements
   - Best for: Shimmer buttons, glowing borders, tactile toggles, loaders, badge pills, and crisp CSS/Tailwind hover micro-interactions.

2. **21st.dev — Community React & Tailwind Blocks**
   - URL: https://21st.dev/community/components
   - Best for: Production-ready hero sections, floating navbars, pricing matrices, asymmetric bento grids, infinite marquees, and modern CTA buttons compatible with React/Tailwind.

3. **Aceternity UI — Animated Showcase Components**
   - URL: https://ui.aceternity.com/components
   - Best for: Mouse-following Spotlight cards, Bento Grids, Floating Navbars, Moving Border / Hover Border Gradient buttons, ambient grid/dot backgrounds, and smooth scroll-linked sections (using `motion`).

4. **LottieFiles — Lightweight Vector Motion Graphics**
   - URL: https://lottiefiles.com/free-animations/code
   - Best for: Lightweight vector motion graphics (NFC waves, scan/tap feedback, checkout success, analytics loops) to complement product UI without heavy video payloads.

5. **React Bits — Animated Text, Cards & Interactions**
   - URL: https://reactbits.dev/get-started/index
   - Best for: `BlurText`, `ShinyText`, `CountUp` animated numbers, `SpotlightCard`, `GlareHover`, and `Magnet` cursor-reactive micro-interactions.

6. **getdesign.md — High-Craft Design Systems (`DESIGN.md`)**
   - URL: https://getdesign.md/
   - Best for: Typography scale, tight negative display tracking, hairline borders, surface layering, tabular numerals, and color restraint inspired by **Linear**, **Stripe**, and **Vercel**.

7. **MotionSites.ai — Motion-First Layout Presets**
   - URL: https://motionsites.ai/
   - Best for: Motion-first website choreography, hero pacing, staggered section reveals, dark/light contrast rhythm, and bespoke agency-level visual hierarchy.

## Selection & Quality Checklist

When applying patterns from these sources:
- Keep **one cohesive palette** (do not mix random neon gradients across sections).
- Prefer **custom lightweight primitives** in `src/components/ui/` powered by the installed `motion` library and pure CSS keyframes rather than adding redundant heavy dependencies.
- Honor **`prefers-reduced-motion: reduce`** globally.
- Pair **bold display typography** with tight negative tracking (`tracking-tight` / `-0.03em`), generous vertical whitespace, hairline borders, subtle layered elevation, and `tabular-nums` for every metric and price.
- Every section should feel calm, sharp, interactive, and cohesive on both `1280px` laptops and mobile viewports.
