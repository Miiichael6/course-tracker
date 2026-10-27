import { percent } from "../../utils/format";
import Icon from "../Icon";

interface Props {
  title: string;
  completed: number;
  total: number;
  sidebarOpen: boolean;
  onBack: () => void;
  onToggleSidebar: () => void;
}

export default function TopBar({ title, completed, total, sidebarOpen, onBack, onToggleSidebar }: Props) {
  const done = percent(completed, total);

  return (
    <header className="topbar">
      <button className="topbar__button" onClick={onBack} title="Volver a la biblioteca">
        <Icon name="back" />
      </button>
      <h1 className="topbar__title" title={title}>
        {title}
      </h1>

      <div className="topbar__progress" aria-label={`${done}% completado`}>
        <div className="topbar__ring" style={{ "--done": `${done}%` } as React.CSSProperties}>
          <Icon name="check" size={14} />
        </div>
        <span>
          {completed} de {total} clases · {done}%
        </span>
      </div>

      <button
        className={`topbar__button ${sidebarOpen ? "topbar__button--active" : ""}`}
        onClick={onToggleSidebar}
        title={sidebarOpen ? "Ocultar el contenido del curso" : "Mostrar el contenido del curso"}
      >
        <Icon name="sidebar" />
      </button>
    </header>
  );
}
