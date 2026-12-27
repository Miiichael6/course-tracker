import { t } from "../../i18n";
import type { Lecture, Resource, Section } from "../../types";
import ResourceList from "./ResourceList";

interface Props {
  lecture: Lecture;
  section: Section;
  onOpen: (resource: Resource) => void;
  onReveal: (resource: Resource) => void;
}

/** Files that share the lecture's number, then the loose files of its section. */
export default function ResourcesTab({ lecture, section, onOpen, onReveal }: Props) {
  if (lecture.resources.length === 0 && section.resources.length === 0) {
    return <p className="tab-empty muted">{t("Esta clase y su sección no tienen recursos.")}</p>;
  }

  return (
    <div className="resources-tab">
      {lecture.resources.length > 0 && (
        <section>
          <h3 className="tab-heading">{t("De esta clase")}</h3>
          <ResourceList resources={lecture.resources} onOpen={onOpen} onReveal={onReveal} />
        </section>
      )}
      {section.resources.length > 0 && (
        <section>
          <h3 className="tab-heading">
            {t("De la sección {n}: {title}", { n: section.index, title: section.title })}
          </h3>
          <ResourceList resources={section.resources} onOpen={onOpen} onReveal={onReveal} />
        </section>
      )}
    </div>
  );
}
