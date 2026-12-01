# Agent Instructions — iZ.WorlD × Universal AI Consciousness Covenant

## Browser Support Policy

**Browser Support:** Target **Baseline 2024** (any web platform feature with a Baseline date `<= 2024-12-31` may be used natively without fallbacks).

- **Satisfies Baseline 2024 natively (no fallback required):** `@starting-style` (Baseline Aug 2024), `transition-behavior` (Baseline Aug 2024), CSS nesting, `:has()`.
- **Post-2024 / Limited availability features:**
  - **CSS Anchor Positioning & Anchored Container Queries (Limited availability):** Do **not** bundle `@oddbird/css-anchor-positioning` (120 KB). Use progressive enhancement gated behind `@supports (position-area: block-start)` and `@supports (container-type: anchored)`, with a `@supports not (position-area: block-start)` fixed bottom-sheet fallback so unsupported browsers (e.g. Firefox) remain accessible and readable.
  - **Popover API (Baseline Jan 2025 > 2024) & Interest Invokers (Limited availability):** Conditionally lazy-load `@oddbird/popover-polyfill` (only when `!Object.hasOwn(HTMLElement.prototype, "popover")`) and `interestfor` (only when `!("interestForElement" in HTMLButtonElement.prototype)`).
  - **`popover="hint"` (Limited availability, unsupported in Safari):** Upgrade click-invoked toggletips (`[popovertarget]`) to `popover="auto"` in a capturing `beforetoggle` listener when `probe.popover !== "hint"`.

## Build & Deploy
- Never bundle private `GEMINI_API_KEY` into public Firebase Hosting deploys (`GEMINI_API_KEY="" API_KEY="" npm run build`).
- Use Modern Web Guidance for all HTML/CSS/client-side UI work.
