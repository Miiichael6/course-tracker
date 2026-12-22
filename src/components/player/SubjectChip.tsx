import HoverTooltip from "./HoverTooltip";
import SubjectDot from "./SubjectDot";

interface Props {
  name: string;
  /** Color slot of the subject. */
  color: number | undefined;
  /** The chip sits above the title's button, which covers the row, so it opens the lecture itself. */
  onClick: () => void;
}

/** A lecture's subject, cut when long; hovering it shows the whole name. */
export default function SubjectChip({ name, color, onClick }: Props) {
  return (
    <HoverTooltip className="subject-chip" onClick={onClick}>
      <SubjectDot color={color} />
      {name}
    </HoverTooltip>
  );
}
