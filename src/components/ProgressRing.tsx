import type { CSSProperties } from "react";
import Icon from "./Icon";

const STROKE = 3;

interface Props {
  /** Between 0 and 1. */
  value: number;
  size: number;
  /** Completed: filled shape with a check instead of the outline. */
  done?: boolean;
  /** Shows the percentage inside the ring (only readable from ~32 px). */
  showLabel?: boolean;
  /** A circle instead of a square, as in the player. */
  circular?: boolean;
}

/** Square or circular outline that fills up, showing how much of a lecture or section is done. */
export default function ProgressRing({ value, size, done = false, showLabel = false, circular = false }: Props) {
  const start = STROKE / 2;
  const end = size - STROKE / 2;
  const radius = (end - start) / 2;
  const perimeter = circular ? 2 * Math.PI * radius : 4 * (end - start);
  // Clockwise from the middle of the top side, where the fill starts.
  const outline = circular
    ? `M${size / 2} ${start}A${radius} ${radius} 0 0 1 ${size / 2} ${end}A${radius} ${radius} 0 0 1 ${size / 2} ${start}Z`
    : `M${size / 2} ${start}H${end}V${end}H${start}V${start}Z`;
  const className = `progress-ring ${circular ? "progress-ring--circular" : ""}`;
  const fraction = Math.min(1, Math.max(0, value));

  if (done) {
    return (
      <span className={`${className} progress-ring--done`} style={{ width: size, height: size }}>
        <Icon name="check" size={Math.round(size * 0.6)} />
      </span>
    );
  }

  return (
    <span className={className} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <path className="progress-ring__track" d={outline} strokeWidth={STROKE} />
        <path
          className="progress-ring__fill"
          d={outline}
          strokeWidth={STROKE}
          strokeDasharray={perimeter}
          strokeDashoffset={perimeter * (1 - fraction)}
          // Lets the fill animate in from empty when the ring appears.
          style={{ "--ring-perimeter": perimeter } as CSSProperties}
        />
      </svg>
      {showLabel && <span className="progress-ring__label">{Math.round(fraction * 100)}%</span>}
    </span>
  );
}
