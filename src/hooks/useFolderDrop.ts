import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useEffect, useRef, useState } from "react";

/** Listens for files dropped on the window; returns whether something is being dragged over it. */
export function useFolderDrop(onDrop: (path: string) => void): boolean {
  const [dragging, setDragging] = useState(false);
  const onDropRef = useRef(onDrop);

  useEffect(() => {
    onDropRef.current = onDrop;
  }, [onDrop]);

  useEffect(() => {
    const unlisten = getCurrentWebview().onDragDropEvent(({ payload }) => {
      switch (payload.type) {
        case "enter":
        case "over":
          setDragging(true);
          break;
        case "leave":
          setDragging(false);
          break;
        case "drop":
          setDragging(false);
          if (payload.paths[0]) onDropRef.current(payload.paths[0]);
          break;
      }
    });
    return () => {
      unlisten.then((stop) => stop());
    };
  }, []);

  return dragging;
}
