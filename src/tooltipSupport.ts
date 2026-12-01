// Modern Web Guidance runtime support for accessible anchored popover tooltips:
// - Upfront ARIA wiring for [interestfor] + [popover="hint"] (before polyfills)
// - Conditional polyfills for Popover API, interestfor, and CSS Anchor Positioning
// - Safari/limited-support beforetoggle upgrade for toggletip popover="hint" -> "auto"
// - Discrete display & top-layer exit feature detection

const ownedExpandedTriggers = new WeakSet<Element>();
let initialized = false;
let toggleListenerBound = false;
let supportsDisplayTransitionCache: boolean | undefined;

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function getAccessibleName(el: Element): string {
  const labelledBy = el.getAttribute("aria-labelledby");
  if (labelledBy) {
    const parts = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
    const norm = normalizeText(parts);
    if (norm) return norm;
  }

  const ariaLabel = normalizeText(el.getAttribute("aria-label"));
  if (ariaLabel) return ariaLabel;

  let text = "";
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      text += ` ${node.textContent ?? ""}`;
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const child = node as Element;
      if (child.tagName === "IMG") {
        text += ` ${child.getAttribute("alt") ?? ""}`;
      } else {
        text += ` ${child.textContent ?? ""}`;
      }
    }
  });
  const normText = normalizeText(text);
  if (normText) return normText;

  return normalizeText(el.getAttribute("title"));
}

function isPopoverOpen(el: Element): boolean {
  try {
    return el.matches(":popover-open");
  } catch {
    return el.classList.contains(":popover-open");
  }
}

function bindDocumentToggleSync() {
  if (toggleListenerBound || typeof document === "undefined") return;
  toggleListenerBound = true;

  // toggle does not bubble — use capture phase on document
  document.addEventListener(
    "toggle",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.id) return;
      const open = isPopoverOpen(target);
      const triggers = document.querySelectorAll(`[interestfor="${CSS.escape(target.id)}"]`);
      triggers.forEach((trigger) => {
        if (ownedExpandedTriggers.has(trigger)) {
          trigger.setAttribute("aria-expanded", String(open));
        }
      });
    },
    true
  );
}

/**
 * Wires explicit ARIA attributes for all [interestfor] triggers targeting [popover="hint"]
 * elements. Must run upfront (before polyfills) and can be re-called for dynamically inserted content.
 */
export function wireInterestHints(root: ParentNode = document): void {
  if (typeof document === "undefined") return;
  bindDocumentToggleSync();

  const triggers = root.querySelectorAll("[interestfor]");
  triggers.forEach((trigger) => {
    const targetId = trigger.getAttribute("interestfor");
    if (!targetId) return;
    const hint = document.getElementById(targetId);
    if (!hint || hint.getAttribute("popover") !== "hint") return;

    const triggerName = getAccessibleName(trigger);
    const hintText = normalizeText(hint.textContent);
    if (triggerName && hintText && triggerName.toLowerCase() === hintText.toLowerCase()) {
      return;
    }

    if (!hint.hasAttribute("role")) {
      hint.setAttribute("role", "tooltip");
    }

    if (!triggerName) {
      if (!trigger.hasAttribute("aria-labelledby")) {
        trigger.setAttribute("aria-labelledby", targetId);
      }
      return;
    }

    const activatesHint =
      trigger.getAttribute("popovertarget") === targetId ||
      trigger.getAttribute("commandfor") === targetId;

    if (activatesHint) {
      if (!trigger.hasAttribute("aria-expanded")) {
        trigger.setAttribute("aria-expanded", String(isPopoverOpen(hint)));
        ownedExpandedTriggers.add(trigger);
      }
    } else if (!trigger.hasAttribute("aria-describedby")) {
      trigger.setAttribute("aria-describedby", targetId);
    }
  });
}

export function canTransitionDisplay(): boolean {
  if (supportsDisplayTransitionCache !== undefined) return supportsDisplayTransitionCache;
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransitionCache = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransitionCache;
}

export function supportsTopLayerExit(): boolean {
  return typeof window !== "undefined" && Boolean(window.CSS?.supports?.("overlay", "auto")) && canTransitionDisplay();
}

export function initTooltipEnhancements(): void {
  if (initialized || typeof window === "undefined" || typeof document === "undefined") return;
  initialized = true;

  // 1. Wire explicit ARIA upfront before any polyfill executes
  wireInterestHints(document);

  // 2. Conditionally load Popover API polyfill ONLY when native support is missing
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    void import("@oddbird/popover-polyfill");
  } else {
    // 3. Where native popover exists without popover="hint" (e.g. Safari), upgrade click-invoked
    //    toggletips from "hint" (which falls back to "manual") to "auto" in capturing beforetoggle
    const probe = document.createElement("div");
    (probe as HTMLElement & { popover: string }).popover = "hint";
    if ((probe as HTMLElement & { popover: string }).popover !== "hint") {
      document.addEventListener(
        "beforetoggle",
        (event) => {
          const ev = event as Event & { newState?: string };
          const target = event.target;
          if (!(target instanceof HTMLElement) || !target.id) return;
          const isToggletip =
            target.getAttribute("popover") === "hint" &&
            Boolean(document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`));
          if (ev.newState === "open" && isToggletip) {
            (target as HTMLElement & { popover: string }).popover = "auto";
          }
        },
        true
      );
    }
  }

  // 4. Conditionally load Interest Invoker polyfill ONLY when native interestForElement is missing
  if (!("interestForElement" in HTMLButtonElement.prototype)) {
    void import("interestfor");
  }

  // 5. Conditionally load CSS Anchor Positioning polyfill ONLY when anchor-name is unsupported
  if (!window.CSS?.supports?.("anchor-name: --a")) {
    void import("@oddbird/css-anchor-positioning");
  }
}
