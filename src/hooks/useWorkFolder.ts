import { open } from "@tauri-apps/plugin-dialog";
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { t } from "../i18n";
import type { FolderApp, WorkFolder } from "../types";
import { baseName } from "../utils/baseName";
import {
  loadDefaultFolderApp,
  loadFolderApps,
  saveDefaultFolderApp,
  saveFolderApps,
} from "../utils/preferences";

const appName = (path: string) => baseName(path).replace(/\.exe$/i, "");

/** The user's own folder for a course: undefined while it loads, null when none was chosen. */
export function useWorkFolder(courseId: string) {
  const [folder, setFolder] = useState<WorkFolder | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  /** Undefined while they load. */
  const [apps, setApps] = useState<FolderApp[] | undefined>(undefined);
  const [defaultPath, setDefaultPath] = useState(loadDefaultFolderApp);

  useEffect(() => {
    let stale = false;
    api
      .getWorkFolder(courseId)
      .then((loaded) => !stale && setFolder(loaded))
      .catch((e) => !stale && setError(String(e)));
    return () => {
      stale = true;
    };
  }, [courseId]);

  /** Installed editors and terminal, then the programs the user added. */
  const loadApps = useCallback(async () => {
    const loaded = await api.getFolderApps(loadFolderApps()).catch(() => []);
    setApps(loaded);
    return loaded;
  }, []);

  // Only to show the icon of the default program; the menu loads them again when it opens.
  const needsIcon = defaultPath !== null && Boolean(folder?.exists);
  useEffect(() => {
    if (needsIcon) loadApps();
  }, [needsIcon, loadApps]);

  // One that was uninstalled is not in the list: the user is asked to choose again.
  const defaultApp =
    defaultPath === null
      ? undefined
      : apps
        ? apps.find((app) => app.path.toLowerCase() === defaultPath.toLowerCase())
        : { name: appName(defaultPath), path: defaultPath, icon: null };

  const changeDefault = (path: string | null) => {
    saveDefaultFolderApp(path);
    setDefaultPath(path);
  };

  const attempt = useCallback(async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(String(e));
    }
  }, []);

  const pick = () =>
    attempt(async () => {
      const chosen = await open({
        directory: true,
        title: t("Elige tu carpeta de trabajo para este curso"),
        defaultPath: folder?.exists ? folder.path : undefined,
      });
      if (typeof chosen !== "string") return;
      await api.setWorkFolder(courseId, chosen);
      setFolder({ path: chosen, exists: true });
    });

  const unlink = () =>
    attempt(async () => {
      await api.setWorkFolder(courseId, null);
      setFolder(null);
    });

  /** The folder may have been moved or deleted since it was loaded, so it is checked again first. */
  const openWith = (opener: (path: string) => Promise<void>) =>
    attempt(async () => {
      const latest = await api.getWorkFolder(courseId);
      setFolder(latest);
      if (latest?.exists) await opener(latest.path);
    });

  /** Opens the folder with a program, which becomes the default one for every course. */
  const openWithApp = (app: string) =>
    openWith(async (path) => {
      try {
        await api.openFolderWith(app, path);
        changeDefault(app);
      } catch (e) {
        // One that no longer opens (uninstalled, moved) leaves the list.
        saveFolderApps(loadFolderApps().filter((added) => added !== app));
        if (app === defaultPath) changeDefault(null);
        throw e;
      }
    });

  /** Asks for a program, opens the folder with it and keeps it in the list. */
  const pickApp = () =>
    attempt(async () => {
      const app = await open({
        title: t("Elige la aplicación"),
        filters: [{ name: t("Aplicaciones"), extensions: ["exe"] }],
      });
      if (typeof app !== "string") return;
      saveFolderApps([...loadFolderApps().filter((added) => added !== app), app]);
      await loadApps();
      await openWithApp(app);
    });

  return {
    folder,
    error,
    pick,
    unlink,
    openInExplorer: () => openWith(api.openExternal),
    defaultApp,
    loadApps,
    openWithApp,
    pickApp,
  };
}
