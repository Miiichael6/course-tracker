import { forgetToursSeen } from "../../utils/preferences";
import Icon from "../Icon";

interface Props {
  active: boolean;
  onChange: (active: boolean) => void;
}

/**
 * Shows the library as a new user finds it, without touching the real courses; pressed again, they come
 * back as if just added, with their own tour. Development only: the library leaves it out of the final build.
 */
export default function EmptyStartDevButton({ active, onChange }: Props) {
  const toggle = () => {
    if (!active) forgetToursSeen();
    onChange(!active);
  };
  return (
    <button className="button button--ghost button--small" onClick={toggle} aria-pressed={active} title="Solo en desarrollo">
      <Icon name={active ? "back" : "eye"} size={16} /> {active ? "Volver a mis cursos" : "Inicio vacío"}
    </button>
  );
}
