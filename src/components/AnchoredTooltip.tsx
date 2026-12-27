import React, { useEffect, useId, useRef } from "react";
import { wireInterestHints } from "../tooltipSupport";

interface AnchoredTooltipProps {
  /** Visible trigger label or short icon text (e.g. "i" or "?") */
  triggerLabel: string;
  /** Accessible name describing what the button reveals (mandatory for icon/toggletip triggers) */
  ariaLabel: string;
  /** Tooltip / toggletip body content */
  content: React.ReactNode;
  /** "toggletip" uses interestfor + popovertargetaction="show"; "tooltip" uses interestfor only */
  mode?: "toggletip" | "tooltip";
  /** Optional click callback when used in action tooltip mode */
  onClick?: () => void;
  /** Optional CSS class for the trigger button */
  triggerClassName?: string;
}

export const AnchoredTooltip: React.FC<AnchoredTooltipProps> = ({
  triggerLabel,
  ariaLabel,
  content,
  mode = "toggletip",
  onClick,
  triggerClassName = "tooltip-trigger",
}) => {
  const reactId = useId();
  const safeId = reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const tooltipId = `mwg-tip-${safeId}`;
  const wrapRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (wrapRef.current) {
      wireInterestHints(wrapRef.current);
    }
  }, [tooltipId, mode]);

  const anchorName = `--${tooltipId}`;
  const triggerAttrs =
    mode === "toggletip"
      ? {
          interestfor: tooltipId,
          popoverTarget: tooltipId,
          popoverTargetAction: "show" as const,
        }
      : {
          interestfor: tooltipId,
        };

  return (
    <span ref={wrapRef} className="tooltip-wrap">
      <button
        type="button"
        className={triggerClassName}
        aria-label={ariaLabel}
        onClick={onClick}
        style={{ anchorName } as React.CSSProperties}
        {...triggerAttrs}
      >
        {triggerLabel}
      </button>
      <div
        id={tooltipId}
        className="anchored-tooltip"
        popover="hint"
        style={{ positionAnchor: anchorName } as React.CSSProperties}
      >
        <div className="anchored-tooltip-body">
          <div className="anchored-tooltip-inner">{content}</div>
        </div>
      </div>
    </span>
  );
};
