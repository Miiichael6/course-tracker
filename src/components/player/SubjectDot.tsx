interface Props {
  /** Slot of the subject's color (utils/subjects.ts); player.css gives each one its hue. */
  color: number | undefined;
}

/** The colored dot that tells a subject apart at a glance; its name is always next to it. */
export default function SubjectDot({ color }: Props) {
  return <span className="subject-dot" data-color={color} aria-hidden="true" />;
}
