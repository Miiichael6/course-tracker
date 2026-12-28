import { useCallback, useRef, useState, type MouseEvent } from "react";
import { useWorkFolder } from "../../hooks/useWorkFolder";
import { t } from "../../i18n";
import { baseName } from "../../utils/baseName";
import Icon from "../Icon";
import ContextMenu, { type ContextMenuItem, type MenuPoint } from "./ContextMenu";

/** Between a button and its menu. */
const MENU_GAP = 4;

interface Props {
  courseId: string;
}

interface OpenMenu {
  kind: "apps" | "options";
  at: MenuPoint;
  items: ContextMenuItem[];
}

/** Over the list of lectures: the folder where the user practices and takes notes for this course. */
export default function WorkFolderBar({ courseId }: Props) {
  const { folder, error, pick, unlink, openInExplorer, defaultApp, loadApps, openWithApp, pickApp } =
    useWorkFolder(courseId);
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  // Pressing a button already closes its open menu (useDismiss): that click must not open it again.
  const pressedOpen = useRef<OpenMenu["kind"] | null>(null);
  const rememberOpen = () => (pressedOpen.current = menu?.kind ?? null);

  const toggleMenu = async (
    event: MouseEvent<HTMLButtonElement>,
    kind: OpenMenu["kind"],
    items: () => ContextMenuItem[] | Promise<ContextMenuItem[]>,
  ) => {
    const fromPointer = event.detail > 0;
    if (fromPointer && pressedOpen.current === kind) return;
    const { left, top, bottom } = event.currentTarget.getBoundingClientRect();
    setMenu({ kind, at: { x: left, y: bottom + MENU_GAP, above: top - MENU_GAP }, items: await items() });
  };

  const appItems = async (): Promise<ContextMenuItem[]> => {
    const apps = await loadApps();
    return [
      ...apps.map(
        ({ name, path, icon }) =>
          ({
            icon: "code",
            image: icon,
            label: name,
            title: path,
            checked: path === defaultApp?.path,
            onSelect: () => openWithApp(path),
          }) as const,
      ),
      ...(apps.length > 0 ? (["separator"] as const) : []),
      { icon: "plus", label: t("Elegir otra aplicación…"), onSelect: pickApp },
    ];
  };

  const optionItems = (): ContextMenuItem[] => [
    { icon: "folder", label: t("Elegir otra carpeta…"), onSelect: pick },
    { icon: "close", label: t("Quitar el enlace"), title: t("La carpeta y sus archivos no se tocan"), onSelect: unlink },
  ];

  return (
    <>
      {folder === null && (
        <button className="work-folder work-folder--empty" onClick={pick}>
          <Icon name="folder" size={16} />
          {t("Elegir mi carpeta de trabajo")}
        </button>
      )}
      {folder && (
        <div className={`work-folder ${folder.exists ? "" : "work-folder--missing"}`}>
          <button className="work-folder__open" onClick={folder.exists ? openInExplorer : pick} title={folder.path}>
            <Icon name={folder.exists ? "folder" : "alert"} size={18} />
            <span className="work-folder__text">
              <small>{folder.exists ? t("Carpeta de trabajo") : t("Carpeta no encontrada")}</small>
              <span>{baseName(folder.path)}</span>
            </span>
          </button>
          {folder.exists && defaultApp && (
            <button
              className="icon-button work-folder__app"
              onClick={() => openWithApp(defaultApp.path)}
              aria-label={t("Abrir con {app}", { app: defaultApp.name })}
              title={t("Abrir con {app}", { app: defaultApp.name })}
            >
              {defaultApp.icon ? <img src={defaultApp.icon} alt="" /> : <Icon name="code" size={18} />}
            </button>
          )}
          {folder.exists && (
            <button
              className={defaultApp ? "icon-button work-folder__change" : "work-folder__with"}
              onPointerDown={rememberOpen}
              onClick={(event) => toggleMenu(event, "apps", appItems)}
              aria-haspopup="menu"
              aria-expanded={menu?.kind === "apps"}
              aria-label={defaultApp && t("Cambiar de aplicación")}
              title={defaultApp && t("Cambiar de aplicación")}
            >
              {!defaultApp && t("Abrir con")} <Icon name="chevronDown" size={14} />
            </button>
          )}
          <button
            className="icon-button"
            onPointerDown={rememberOpen}
            onClick={(event) => toggleMenu(event, "options", optionItems)}
            aria-haspopup="menu"
            aria-expanded={menu?.kind === "options"}
            aria-label={t("Opciones de la carpeta de trabajo")}
            title={t("Opciones")}
          >
            <Icon name="more" size={16} />
          </button>
        </div>
      )}
      {error && <p className="alert work-folder__error">{error}</p>}
      {menu && (
        <ContextMenu
          key={menu.kind}
          at={menu.at}
          label={menu.kind === "apps" ? t("Abrir con") : t("Opciones de la carpeta de trabajo")}
          items={menu.items}
          onClose={closeMenu}
        />
      )}
    </>
  );
}
