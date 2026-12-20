import { createContext, useContext, type RefObject } from "react";

/**
 * The open dialog, if there is one. A <dialog> lies above everything else on
 * the page, so menus and tooltips opened inside it must be drawn inside it too.
 */
export const PopupContainerContext = createContext<RefObject<HTMLElement | null> | undefined>(undefined);

export const usePopupContainer = () => useContext(PopupContainerContext);
