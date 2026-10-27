import type { CSSProperties } from "react";
import Icon from "./Icon";

const STROKE = 3;

interface Props {
  /** Between 0 and 1. */
  value: number;
  size: number;
  /** Completed: filled disc with a check instead of the ring. */
  done?: boolean;
  /** Shows the percentage inside the ring (only readable from ~32 px). */
  showLabel?: boolean;
}

/** Donut showing how much of a lecture or section is done. */
export default function ProgressRing({ value, size, done = false, showLabel = false }: Props) {
  const radius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = Math.min(1, Math.max(0, value));

  if (done) {
    return (
      <span className="progress-ring progress-ring--done" style={{ width: size, height: size }}>
        <Icon name="check" size={Math.round(size * 0.6)} />
      </span>
    );
  }

  return (
    <span className="progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="progress-ring__track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={STROKE} />
        <circle
          className="progress-ring__fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={STROKE}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          // Lets the fill animate in from empty when the ring appears.
          style={{ "--ring-circumference": circumference } as CSSProperties}
        />
      </svg>
      {showLabel && <span className="progress-ring__label">{Math.round(fraction * 100)}%</span>}
    </span>
  );
}
