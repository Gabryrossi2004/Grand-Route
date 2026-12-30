// Il ponte con il programma per Windows (desktop/preload.cjs): esiste solo dentro al programma, nel browser manca.
export type DesktopBridge = {
  /** Da che parte dell'avatar c'è più spazio: «above» sopra, «left» verso sinistra. */
  place: () => Promise<{ above: boolean; left: boolean }>;
  /** «large»: la finestra grande, che resta aperta anche cliccando altrove. */
  setOpen: (open: boolean, large?: boolean) => Promise<void>;
  dragStart: () => void;
  dragEnd: () => void;
  openPage: (path: string) => void;
  /** Il gestionale in una finestra del programma: ci si passa un file (src/lib/zefiroFile.ts). */
  openWork: (path: string) => void;
  /** Invia un'email con Outlook classico. «queued»: è in uscita. «unsure»: potrebbe essere partita. «no»: Outlook non c'è e non è partito niente. Manca prima della 0.3.0. */
  sendMail?: (mail: { to: string[]; subject: string; text: string }) => Promise<"sent" | "queued" | "unsure" | "no">;
  notify: (n: { title: string; body: string; path: string }) => void;
  /** La lingua scelta sul sito vale anche per il menu del programma. */
  setLanguage: (lang: "it" | "en") => void;
  showMenu: () => void;
  /** Il programma chiede di aprire o chiudere il riquadro (icona accanto all'orologio, clic fuori). Torna come smettere. */
  onOpen: (listener: (open: boolean) => void) => () => void;
};

export const desktopBridge = (): DesktopBridge | null =>
  typeof window === "undefined" ? null : ((window as unknown as { grandRouteDesktop?: DesktopBridge }).grandRouteDesktop ?? null);
