import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

/** Gap kept between the tooltip and the window edges, and between it and its text. */
const EDGE = 8;
const GAP = 6;

interface Props {
  className: string;
  /** What the tooltip shows; the children unless given. */
  tooltip?: ReactNode;
  onClick?: () => void;
  children: ReactNode;
}

/** A one-line text of the syllabus; when it is cut, hovering it shows it whole in a tooltip. */
export default function HoverTooltip({ className, tooltip, onClick, children }: Props) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const close = useCallback(() => setHovered(false), []);

  return (
    <>
      <span
        ref={anchorRef}
        className={className}
        onClick={onClick}
        onMouseEnter={({ currentTarget: text }) => setHovered(text.scrollWidth > text.clientWidth)}
        onMouseLeave={close}
      >
        {children}
      </span>
      {hovered && (
        <Tooltip anchor={anchorRef} onClose={close}>
          {tooltip ?? children}
        </Tooltip>
      )}
    </>
  );
}

interface TooltipProps {
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
}

/** Portaled out of the list, which would cut it. Above the text, or below when it doesn't fit. */
function Tooltip({ anchor, onClose, children }: TooltipProps) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!anchor.current || !tooltipRef.current) return;
    const text = anchor.current.getBoundingClientRect();
    // Layout size: the opening animation doesn't change it.
    const { offsetWidth: width, offsetHeight: height } = tooltipRef.current;
    const centered = text.left + text.width / 2 - width / 2;
    const above = text.top - height - GAP;
    setPosition({
      left: Math.max(EDGE, Math.min(centered, window.innerWidth - width - EDGE)),
      top: above >= EDGE ? above : text.bottom + GAP,
    });
  }, [anchor]);

  // The text moves away from under it.
  useEffect(() => {
    document.addEventListener("scroll", onClose, true);
    return () => document.removeEventListener("scroll", onClose, true);
  }, [onClose]);

  return createPortal(
    <div ref={tooltipRef} className="hover-tooltip" role="tooltip" style={position}>
      {children}
    </div>,
    document.body,
  );
}
