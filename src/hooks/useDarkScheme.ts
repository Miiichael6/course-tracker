import { useSyncExternalStore } from "react";

const scheme = window.matchMedia("(prefers-color-scheme: dark)");

function subscribe(onChange: () => void) {
  scheme.addEventListener("change", onChange);
  return () => scheme.removeEventListener("change", onChange);
}

/** Whether the interface is dark right now, whether Windows or the user's chosen mode decides it. */
export function useDarkScheme(): boolean {
  return useSyncExternalStore(subscribe, () => scheme.matches);
}
