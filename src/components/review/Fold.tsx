import type { ReactNode } from "react";

interface Props {
  open: boolean;
  children: ReactNode;
}

/** Content that folds away. It stays mounted, but out of reach of the keyboard while folded. */
export default function Fold({ open, children }: Props) {
  return (
    <div className={`fold ${open ? "is-open" : ""}`} inert={!open}>
      <div className="fold__content">{children}</div>
    </div>
  );
}
