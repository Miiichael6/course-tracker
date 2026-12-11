import { useCallback, useEffect, useState } from "react";
import { api, WIDGET_REFRESH_EVENT } from "../api";
import type { GoalSummary, RecentItem } from "../types";
import { useAppEvent } from "./useAppEvent";

/** The goal is read again at least this often, so the day turns over at midnight without any study. */
const SUMMARY_REFRESH_MS = 60_000;

export interface WidgetData {
  /** Null while loading or if it couldn't be read. */
  summary: GoalSummary | null;
  /** The lecture opened last, from which "Continuar" picks up. */
  latest: RecentItem | undefined;
  /** Goes up each time the app reports study, so the lecture to continue is read again. */
  version: number;
}

/** What the desktop widget shows: read on start, whenever the app reports study, and the goal every minute. */
export function useWidgetData(): WidgetData {
  const [summary, setSummary] = useState<GoalSummary | null>(null);
  const [latest, setLatest] = useState<RecentItem | undefined>();
  const [version, setVersion] = useState(0);

  // Failed reads keep showing the last values; the next refresh tries again.
  const refreshSummary = useCallback(() => {
    api.getGoalSummary().then(setSummary).catch(() => {});
  }, []);

  const refreshAll = useCallback(() => {
    refreshSummary();
    api
      .getRecent()
      .then((recent) => {
        setLatest(recent[0]);
        setVersion((current) => current + 1);
      })
      .catch(() => {});
  }, [refreshSummary]);

  useEffect(() => {
    refreshAll();
    const timer = setInterval(refreshSummary, SUMMARY_REFRESH_MS);
    return () => clearInterval(timer);
  }, [refreshAll, refreshSummary]);
  useAppEvent(WIDGET_REFRESH_EVENT, refreshAll);

  return { summary, latest, version };
}
