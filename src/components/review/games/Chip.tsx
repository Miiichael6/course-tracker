import type { ChipPlacement } from "../../../hooks/useChipPlacement";

interface Props {
  id: string;
  label: string;
  chips: ChipPlacement;
  disabled: boolean;
  className?: string;
}

/** A word or phrase that is dragged, or picked and then placed. */
export default function Chip({ id, label, chips, disabled, className = "" }: Props) {
  const picked = chips.selected === id;
  return (
    <button
      {...chips.dragProps(id)}
      data-flip={id}
      className={`review-chip ${picked ? "is-selected" : ""} ${className}`}
      aria-pressed={picked}
      disabled={disabled}
      onClick={(event) => {
        // The zone around it takes clicks too.
        event.stopPropagation();
        chips.pressChip(id);
      }}
    >
      {label}
    </button>
  );
}
