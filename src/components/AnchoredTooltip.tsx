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
  const anchorIdent = `--anchor-${safeId}`;
  const wrapRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (wrapRef.current) {
      wireInterestHints(wrapRef.current);
    }
  }, [tooltipId, mode]);

  const triggerAttrs: Record<string, string> =
    mode === "toggletip"
      ? {
          interestfor: tooltipId,
          popovertarget: tooltipId,
          popovertargetaction: "show",
        }
      : {
          interestfor: tooltipId,
        };

  const popoverAttrs: Record<string, string> = {
    popover: "hint",
  };

  return (
    <span ref={wrapRef} className="tooltip-wrap">
      <button
        type="button"
        className={triggerClassName}
        aria-label={ariaLabel}
        onClick={onClick}
        style={{ anchorName: anchorIdent } as React.CSSProperties}
        {...triggerAttrs}
      >
        {triggerLabel}
      </button>
      <div
        id={tooltipId}
        className="anchored-tooltip"
        style={{ positionAnchor: anchorIdent } as React.CSSProperties}
        {...popoverAttrs}
      >
        <div className="anchored-tooltip-body">
          <div className="anchored-tooltip-inner">{content}</div>
        </div>
      </div>
    </span>
  );
};
