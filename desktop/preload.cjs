// L'unico passaggio fra la pagina e il programma: poche funzioni, controllate anche da main.cjs.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("grandRouteDesktop", {
  place: () => ipcRenderer.invoke("zefiro:place"),
  setOpen: (open, large) => ipcRenderer.invoke("zefiro:open", open === true, large === true),
  dragStart: () => ipcRenderer.send("zefiro:drag", true),
  dragEnd: () => ipcRenderer.send("zefiro:drag", false),
  openPage: (path) => ipcRenderer.send("zefiro:page", String(path)),
  openWork: (path) => ipcRenderer.send("zefiro:work", String(path)),
  sendMail: (m) => ipcRenderer.invoke("zefiro:mail", { to: Array.isArray(m?.to) ? m.to.map(String) : [], subject: String(m?.subject ?? ""), text: String(m?.text ?? "") }),
  notify: (n) => ipcRenderer.send("zefiro:notify", { title: String(n?.title ?? ""), body: String(n?.body ?? ""), path: String(n?.path ?? "") }),
  setLanguage: (lang) => ipcRenderer.send("zefiro:language", String(lang)),
  showMenu: () => ipcRenderer.send("zefiro:menu"),
  // solo per la pagina di riserva (locale/): entrare o riprovare
  wake: () => ipcRenderer.send("zefiro:wake"),
  onOpen: (listener) => {
    const handler = (_event, open) => listener(open === true);
    ipcRenderer.on("zefiro:open", handler);
    return () => ipcRenderer.removeListener("zefiro:open", handler);
  },
});
