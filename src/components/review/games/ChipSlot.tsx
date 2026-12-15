import type { CSSProperties } from "react";
import type { ChipPlacement } from "../../../hooks/useChipPlacement";
import { chipsIn } from "../../../utils/review/placement";
import Chip from "./Chip";
import { markClass } from "./gameProps";

interface Props {
  zone: string;
  /** Read by screen readers while it's empty. */
  name: string;
  /** Text shown while it's empty. */
  placeholder?: string;
  answer: string;
  chips: ChipPlacement;
  labelOf: (id: string) => string;
  checked: boolean;
}

/** A gap for one chip; once checked, a wrong one shows the answer beside it. */
export default function ChipSlot({ zone, name, placeholder, answer, chips, labelOf, checked }: Props) {
  const id: string | undefined = chipsIn(chips.placement, zone)[0];
  const correct = id !== undefined && labelOf(id) === answer;
  return (
    <span
      className={`review-slot ${chips.over === zone ? "is-over" : ""}`}
      style={{ "--chip-width": `${chips.dragWidth ?? 0}px` } as CSSProperties}
      data-drop-zone={zone}
      data-flip-box={zone}
    >
      {id === undefined ? (
        <button
          className={`review-slot__gap ${chips.selected !== null ? "is-waiting" : ""}`}
          aria-label={name}
          disabled={checked}
          onClick={() => chips.pressZone(zone)}
        >
          {placeholder}
        </button>
      ) : (
        <Chip id={id} label={labelOf(id)} chips={chips} disabled={checked} className={markClass(checked, correct)} />
      )}
      {checked && !correct && <span className="review-solution">{answer}</span>}
    </span>
  );
}
