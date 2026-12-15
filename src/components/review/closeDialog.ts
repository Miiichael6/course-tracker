import { createContext, useContext } from "react";

export const CloseDialogContext = createContext<() => void>(() => {});

/** Closes the review dialog around the component, with its exit animation. */
export const useCloseDialog = () => useContext(CloseDialogContext);
