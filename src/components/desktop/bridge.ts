// Il ponte con il programma per Windows (desktop/preload.cjs): esiste solo dentro al programma, nel browser manca.
export type DesktopBridge = {
  /** Da che parte dell'avatar c'è più spazio: «above» sopra, «left» verso sinistra. */
  place: () => Promise<{ above: boolean; left: boolean }>;
  setOpen: (open: boolean) => Promise<void>;
  dragStart: () => void;
  dragEnd: () => void;
  openPage: (path: string) => void;
  notify: (n: { title: string; body: string; path: string }) => void;
  /** La lingua scelta sul sito vale anche per il menu del programma. */
  setLanguage: (lang: "it" | "en") => void;
  showMenu: () => void;
  /** Il programma chiede di aprire o chiudere il riquadro (icona accanto all'orologio, clic fuori). Torna come smettere. */
  onOpen: (listener: (open: boolean) => void) => () => void;
};

export const desktopBridge = (): DesktopBridge | null =>
  typeof window === "undefined" ? null : ((window as unknown as { grandRouteDesktop?: DesktopBridge }).grandRouteDesktop ?? null);
