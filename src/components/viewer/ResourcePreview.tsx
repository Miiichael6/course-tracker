import { useEffect } from "react";
import { fileUrl } from "../../api";
import { useTextDocument } from "../../hooks/useTextDocument";
import type { Resource } from "../../types";
import type { PreviewKind } from "../../utils/fileKinds";
import { formatBytes } from "../../utils/format";
import Icon from "../Icon";
import TextFrame from "./TextFrame";

interface Props {
  resource: Resource;
  kind: PreviewKind;
  onOpenExternally: () => void;
  onReveal: () => void;
  onClose: () => void;
}

function TextPreview({ resource }: { resource: Resource }) {
  const { page, error } = useTextDocument(resource.path, resource.ext);
  return <TextFrame page={page} error={error} title={resource.name} />;
}

function PreviewBody({ resource, kind }: { resource: Resource; kind: PreviewKind }) {
  if (kind === "image") return <img className="resource-preview__image" src={fileUrl(resource.path)} alt={resource.name} />;
  if (kind === "pdf") return <iframe className="frame-viewer" src={fileUrl(resource.path)} title={resource.name} />;
  return <TextPreview resource={resource} />;
}

/** Modal with an image, text/code or pdf resource; Escape or the backdrop closes it. */
export default function ResourcePreview({ resource, kind, onOpenExternally, onReveal, onClose }: Props) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="resource-preview"
        role="dialog"
        aria-modal="true"
        aria-label={resource.name}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="resource-preview__header">
          <div className="resource-preview__title">
            <strong>{resource.name}</strong>
            <span className="muted">{formatBytes(resource.size)}</span>
          </div>
          <button className="button button--ghost button--small" onClick={onOpenExternally}>
            <Icon name="external" size={16} /> Abrir con el sistema
          </button>
          <button className="button button--ghost button--small" onClick={onReveal}>
            <Icon name="folder" size={16} /> Mostrar en carpeta
          </button>
          <button className="icon-button" onClick={onClose} title="Cerrar (Esc)">
            <Icon name="close" size={16} />
          </button>
        </header>
        <div className={`resource-preview__body resource-preview__body--${kind}`}>
          <PreviewBody resource={resource} kind={kind} />
        </div>
      </div>
    </div>
  );
}
