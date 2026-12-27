import { useCallback, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogSize } from "../../hooks/useDialogSize";
import { useDismiss } from "../../hooks/useDismiss";
import { t } from "../../i18n";
import Icon from "../Icon";
import { CloseDialogContext } from "./closeDialog";
import DialogSizeToggle from "./DialogSizeToggle";
import "../../styles/review.css";

interface Props {
  title: string;
  /** Short note beside the title, like the score. */
  status?: string;
  className?: string;
  /** Buttons beside the close one. */
  actions?: ReactNode;
  /** Called once the exit animation ends. */
  onClose: () => void;
  children: ReactNode;
}

/** The window of every review screen: a header over a list and its content. */
export default function ReviewDialog({ title, status, className = "", actions, onClose, children }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const { enabled: full } = useDialogSize();
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => setClosing(true), []);
  // Only Escape: the backdrop, which covers everything, sees the clicks outside by itself.
  useDismiss(true, backdropRef, close);

  // Portaled to <body> like the study map: the app bar can become the containing block of fixed boxes.
  return createPortal(
    <div
      className={`modal-backdrop review-backdrop ${full ? "is-full" : ""} ${closing ? "is-closing" : ""}`}
      ref={backdropRef}
      // On press, not on click: a drag that starts inside and is let go outside doesn't close it.
      onMouseDown={(event) => event.button === 0 && event.target === event.currentTarget && close()}
      onAnimationEnd={(event) => closing && event.target === event.currentTarget && onClose()}
    >
      <div className={`review-dialog ${className}`} role="dialog" aria-modal="true" aria-labelledby="review-title">
        <header className="review-dialog__header">
          <h2 id="review-title">{title}</h2>
          {status && <span className="muted">{status}</span>}
          {actions}
          <DialogSizeToggle />
          <button className="icon-button" onClick={close} title={t("Cerrar")} autoFocus>
            <Icon name="close" size={18} />
          </button>
        </header>
        <CloseDialogContext value={close}>{children}</CloseDialogContext>
      </div>
    </div>,
    document.body,
  );
}
