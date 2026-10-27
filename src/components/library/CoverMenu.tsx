import { useCallback, useRef, useState } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import Icon from "../Icon";

interface Props {
  /** The course already has the user's own image. */
  hasCustom: boolean;
  onPickImage: () => void;
  onUseVideoFrame: () => void;
}

/** Button on a course cover to choose an image of your own or go back to a video frame. */
export default function CoverMenu({ hasCustom, onPickImage, onUseVideoFrame }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);

  const choose = (action: () => void) => () => {
    close();
    action();
  };

  return (
    <div className={`cover-menu ${open ? "is-open" : ""}`} ref={rootRef}>
      <button className="cover-menu__toggle" onClick={() => setOpen(!open)} aria-expanded={open} title="Cambiar portada">
        <Icon name="image" size={16} />
      </button>
      {open && (
        <ul className="menu-list" role="menu">
          <li>
            <button role="menuitem" onClick={choose(onPickImage)}>
              <Icon name="upload" size={14} />
              <span>Elegir una imagen…</span>
            </button>
          </li>
          {hasCustom && (
            <li>
              <button role="menuitem" onClick={choose(onUseVideoFrame)}>
                <Icon name="video" size={14} />
                <span>Usar un fotograma del curso</span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
