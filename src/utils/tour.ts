import { driver, type DriveStep } from "driver.js";
import { t } from "../i18n";
import { prefersReducedMotion } from "./motion";

/** The guided tours of the library: the first opening, with nothing added yet, and once there are courses. */
export type TourId = "welcome" | "library";

interface TourStep {
  /** What the step points at, the first one found. Without it, the step goes in the middle of the window. */
  targets?: string[];
  title: string;
  text: string;
  /** The user can use what is highlighted without leaving the tour. */
  interactive?: boolean;
}

const STEPS: Record<TourId, () => TourStep[]> = {
  welcome: () => [
    {
      title: t("Te damos la bienvenida"),
      text: t("Aquí estudias los cursos que ya tienes guardados en tu equipo. Te mostramos lo básico en menos de un minuto."),
    },
    {
      targets: [".empty-drop"],
      title: t("Agrega tu primer curso"),
      text: t("Elige la carpeta del curso o arrástrala a la ventana. Tus archivos se quedan donde están."),
      interactive: true,
    },
    {
      targets: ['[data-tour="language"]'],
      title: t("Tu idioma"),
      text: t("Desde aquí cambias el idioma de toda la aplicación."),
    },
    {
      targets: ['[data-tour="theme"]'],
      title: t("A tu gusto"),
      text: t("Elige modo claro u oscuro, el color, las sombras y el fondo."),
    },
    {
      targets: ['[data-tour="help"]'],
      title: t("¿Necesitas ayuda?"),
      text: t("Pulsa este botón cuando quieras volver a ver la guía. Cuando agregues un curso te mostraremos el resto."),
    },
  ],
  library: () => [
    {
      targets: [".continue-hero", ".library__title"],
      title: t("Tu aprendizaje"),
      text: t("Al abrir la aplicación, aquí encuentras la última clase que viste para continuar donde la dejaste."),
    },
    {
      targets: [".course-card"],
      title: t("Tus cursos"),
      text: t("Cada curso muestra tu progreso. Ábrelo para ver sus clases, tomar notas y seguir avanzando."),
    },
    {
      targets: [".favorite-toggle"],
      title: t("Marca tus favoritos"),
      text: t("Pasa el cursor sobre un curso y pulsa la estrella para guardarlo como favorito."),
    },
    {
      targets: ['[data-tour="favorites"]'],
      title: t("Encuentra tus favoritos"),
      text: t("Con este filtro ves solo los cursos que marcaste con la estrella."),
    },
    {
      targets: ["#library-tab-recent"],
      title: t("Últimos vistos"),
      text: t("Aquí quedan las clases que abriste hace poco, de todos tus cursos."),
    },
    {
      targets: ['[data-tour="add"]'],
      title: t("Agrega más cursos"),
      text: t("Suma otra carpeta cuando quieras. Y con el botón de ayuda de al lado puedes repetir esta guía."),
    },
  ],
};

/** The steps that have something to point at right now. */
function driveSteps(tour: TourId): DriveStep[] {
  return STEPS[tour]().flatMap(({ targets, title, text, interactive }) => {
    const element = targets?.map((selector) => document.querySelector(selector)).find((found) => found !== null);
    if (targets && !element) return [];
    // By the right edge of what is on the right, so the box doesn't end up against the window's side.
    const align = element && element.getBoundingClientRect().left > window.innerWidth / 2 ? "end" : "start";
    return [{ element, disableActiveInteraction: !interactive, popover: { title, description: text, align } }];
  });
}

/**
 * Shows a tour over the library. `onFinish` runs when the user completes or skips it, not when the
 * returned function closes it.
 */
export function startTour(tour: TourId, onFinish: () => void): () => void {
  const guide = driver({
    steps: driveSteps(tour),
    animate: !prefersReducedMotion(),
    popoverClass: "tour",
    stagePadding: 6,
    stageRadius: 12,
    popoverOffset: 14,
    overlayOpacity: 0.65,
    // A stray click doesn't lose the tour; "Saltar guía" and Escape do close it.
    overlayClickBehavior: "none",
    // The window can still be moved, minimized and closed.
    allowedElements: [".window-controls", ".appbar__brand"],
    showProgress: true,
    progressText: t("Paso {n} de {total}", { n: "{{current}}", total: "{{total}}" }),
    nextBtnText: t("Siguiente"),
    prevBtnText: t("Anterior"),
    doneBtnText: t("Entendido"),
    closeBtnLabel: t("Saltar guía"),
    onPopoverRender: ({ wrapper, footer, progress, closeButton, previousButton }, { driver: current }) => {
      wrapper.prepend(progress);
      closeButton.textContent = t("Saltar guía");
      footer.prepend(closeButton);
      closeButton.hidden = current.isLastStep();
      previousButton.hidden = current.isFirstStep();
    },
    onDestroyed: (_element, _step, { reason }) => {
      if (reason !== "api" && reason !== "replaced") onFinish();
    },
  });
  guide.drive();
  return () => guide.destroy();
}
