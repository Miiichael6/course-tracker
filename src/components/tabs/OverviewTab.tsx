import type { Lecture, Section } from "../../types";
import type { CourseStats } from "../../utils/course";
import { formatLength, percent } from "../../utils/format";
import Icon from "../Icon";

interface Props {
  stats: CourseStats;
  lecture: Lecture;
  section: Section;
  onReveal: () => void;
}

function durationLabel(stats: CourseStats): string {
  if (stats.seconds === 0) return stats.unknownDurations > 0 ? "Calculando…" : "—";
  const length = formatLength(stats.seconds);
  return stats.unknownDurations > 0 ? `${length} (faltan ${stats.unknownDurations} por leer)` : length;
}

export default function OverviewTab({ stats, lecture, section, onReveal }: Props) {
  const figures = [
    { label: "Clases", value: String(stats.lectures) },
    { label: "Secciones", value: String(stats.sections) },
    { label: "Duración", value: durationLabel(stats) },
    { label: "Completado", value: `${percent(stats.done, stats.lectures)} % (${stats.done}/${stats.lectures})` },
  ];

  return (
    <div className="overview-tab">
      <section>
        <h3 className="tab-heading">Sobre este curso</h3>
        <dl className="overview-tab__stats">
          {figures.map((figure) => (
            <div key={figure.label}>
              <dt className="muted">{figure.label}</dt>
              <dd>{figure.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="tab-heading">Clase actual</h3>
        <dl className="overview-tab__details">
          <dt className="muted">Sección</dt>
          <dd>
            {section.index}. {section.title}
          </dd>
          <dt className="muted">Archivo</dt>
          <dd className="overview-tab__file">
            <span title={lecture.path}>{lecture.id}</span>
            <button className="button button--ghost button--small" onClick={onReveal}>
              <Icon name="folder" size={16} /> Mostrar en carpeta
            </button>
          </dd>
        </dl>
      </section>
    </div>
  );
}
