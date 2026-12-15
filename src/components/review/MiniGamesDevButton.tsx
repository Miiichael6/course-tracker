import { useCallback, useState } from "react";
import Icon from "../Icon";
import MiniGamesDialog from "./MiniGamesDialog";

/** Opens the minigame gallery. Development only: the library leaves it out of the final build. */
export default function MiniGamesDevButton() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button className="button button--ghost button--small" onClick={() => setOpen(true)} title="Solo en desarrollo">
        <Icon name="gamepad" size={16} /> Minijuegos
      </button>
      {open && <MiniGamesDialog onClose={close} />}
    </>
  );
}
