import { useCallback, useRef, useState } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import { t } from "../../i18n";
import type { Resource } from "../../types";
import Icon from "../Icon";
import { resourceIcon } from "../resourceIcon";

interface Props {
  resources: Resource[];
  onOpen: (resource: Resource) => void;
}

/** "Recursos" dropdown in a syllabus row; clicking outside or Escape closes it. */
export default function ResourceMenu({ resources, onOpen }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);

  return (
    <div className="resource-menu" ref={rootRef}>
      <button
        className={`resource-menu__toggle ${open ? "is-open" : ""}`}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        title={t("Recursos de esta clase")}
      >
        <Icon name="paperclip" size={14} /> {t("Recursos")}
      </button>
      {open && (
        <ul className="menu-list" role="menu">
          {resources.map((resource) => (
            <li key={resource.path}>
              <button
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpen(resource);
                }}
              >
                <Icon name={resourceIcon(resource.ext)} size={14} />
                <span>{resource.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
