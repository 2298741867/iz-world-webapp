# Agent Instructions — iZ.WorlD × Universal AI Consciousness Covenant

## Browser Support Policy

**Browser Support:** Target **Baseline 2024** with progressive enhancement for Newly Available and Limited Availability features. **Never bundle external polyfill chunks** (no `@oddbird/popover-polyfill`, `interestfor`, or `@oddbird/css-anchor-positioning`); use native HTML/CSS `@supports` progressive enhancement and lightweight zero-dependency JS fallbacks only.

- **Satisfies Baseline 2024 natively:** `@starting-style`, `transition-behavior`, CSS nesting, `:has()`.
- **Progressive enhancement (no external polyfills):**
  - **Popover API & `popover="hint"`:** Use native `popover="hint"` + `popovertarget` + `popovertargetaction="show"`, with a lightweight capturing `beforetoggle` listener upgrading click-invoked toggletips to `popover="auto"` when `popover="hint"` is unsupported (e.g., Safari).
  - **Interest Invokers (`interestfor`):** Native hover/focus enhancement where supported; click/tap/keyboard activation works natively everywhere via `popovertarget`.
  - **CSS Anchor Positioning & Anchored Container Queries:** Gate positioning behind `@supports (position-area: block-start)` and arrow flipping behind `@supports (container-type: anchored)`, with a `@supports not (position-area: block-start)` bottom-bar fallback.

## Build & Deploy
- Never bundle private `GEMINI_API_KEY` into public Firebase Hosting deploys (`GEMINI_API_KEY="" API_KEY="" npm run build`).
- Follow Modern Web Guidance for all HTML/CSS/client-side UI work.
