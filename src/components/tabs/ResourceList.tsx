import { t } from "../../i18n";
import type { Resource } from "../../types";
import { previewKind } from "../../utils/fileKinds";
import { formatBytes } from "../../utils/format";
import Icon from "../Icon";
import { resourceIcon } from "../resourceIcon";

interface Props {
  resources: Resource[];
  onOpen: (resource: Resource) => void;
  onReveal: (resource: Resource) => void;
}

export default function ResourceList({ resources, onOpen, onReveal }: Props) {
  return (
    <ul className="resource-list">
      {resources.map((resource) => (
        <li key={resource.path} className="resource-list__item">
          <Icon name={resourceIcon(resource.ext)} className="resource-list__icon" />
          <span className="resource-list__name" title={resource.name}>
            {resource.name}
          </span>
          <span className="resource-list__size muted">{formatBytes(resource.size)}</span>
          <button
            className="button button--ghost button--small"
            onClick={() => onOpen(resource)}
            title={previewKind(resource.ext) ? t("Vista previa") : t("Abrir con el sistema")}
          >
            {t("Abrir")}
          </button>
          <button className="icon-button" onClick={() => onReveal(resource)} title={t("Mostrar en carpeta")}>
            <Icon name="folder" size={16} />
          </button>
        </li>
      ))}
    </ul>
  );
}
