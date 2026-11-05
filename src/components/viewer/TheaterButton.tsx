import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SHORTCUT_HINTS } from "../../utils/shortcuts";
import Icon from "../Icon";

/**
 * The packaged Video.js skin has no slot for extra controls, so this looks up its right-hand control group
 * (an internal class, hence @videojs/react is pinned) and portals the button in before fullscreen.
 */
const CONTROL_GROUP = ".video-controls-secondary";

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
  active: boolean;
  onToggle: () => void;
}

export default function TheaterButton({ stage, active, onToggle }: Props) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!stage) return;
    const holder = document.createElement("span");
    holder.className = "theater-slot";

    const place = () => {
      const group = stage.querySelector(CONTROL_GROUP);
      if (!group) return false;
      if (holder.parentElement !== group) group.insertBefore(holder, group.lastElementChild);
      return true;
    };

    // The controls may render after the player mounts.
    const observer = new MutationObserver(() => place());
    observer.observe(stage, { childList: true, subtree: true });
    place();
    setSlot(holder);

    return () => {
      observer.disconnect();
      holder.remove();
      setSlot(null);
    };
  }, [stage]);

  if (!slot) return null;

  const label = `${active ? "Salir del" : "Activar el"} modo cine (${SHORTCUT_HINTS.toggleTheater})`;
  return createPortal(
    <button
      type="button"
      className="media-button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
    >
      <Icon name={active ? "theaterExit" : "theater"} className="media-button-icon" />
    </button>,
    slot,
  );
}
