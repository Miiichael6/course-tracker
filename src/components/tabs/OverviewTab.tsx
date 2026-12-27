import { t, tn } from "../../i18n";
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
  if (stats.seconds === 0) return stats.unknownDurations > 0 ? t("Calculando…") : "—";
  const length = formatLength(stats.seconds);
  return stats.unknownDurations > 0 ? tn("{length} (faltan {n} por leer)", stats.unknownDurations, { length }) : length;
}

export default function OverviewTab({ stats, lecture, section, onReveal }: Props) {
  const figures = [
    { label: t("Clases"), value: String(stats.lectures) },
    { label: t("Secciones"), value: String(stats.sections) },
    { label: t("Duración"), value: durationLabel(stats) },
    { label: t("Completado"), value: `${percent(stats.done, stats.lectures)} % (${stats.done}/${stats.lectures})` },
  ];

  return (
    <div className="overview-tab">
      <section>
        <h3 className="tab-heading">{t("Sobre este curso")}</h3>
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
        <h3 className="tab-heading">{t("Clase actual")}</h3>
        <dl className="overview-tab__details">
          <dt className="muted">{t("Sección")}</dt>
          <dd>
            {section.index}. {section.title}
          </dd>
          <dt className="muted">{t("Archivo")}</dt>
          <dd className="overview-tab__file">
            <span title={lecture.path}>{lecture.id}</span>
            <button className="button button--ghost button--small" onClick={onReveal}>
              <Icon name="folder" size={16} /> {t("Mostrar en carpeta")}
            </button>
          </dd>
        </dl>
      </section>
    </div>
  );
}
