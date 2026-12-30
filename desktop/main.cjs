// Zefiro sul computer. Una finestra trasparente, sempre in primo piano, che mostra una sola pagina del sito
// (/zefiro-desktop): quello che Zefiro sa fare sta sul sito, quindi si aggiorna senza reinstallare il programma.
// Qui c'è solo quello che un sito non può fare: stare sullo schermo, spostarsi, avvisare, partire con Windows.
const { app, BrowserWindow, Menu, Notification, Tray, globalShortcut, ipcMain, nativeImage, screen, session, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { BOX, HOME, keepInside, cornerOf, placement, openBounds, pageUrl, externalUrl, whereIs } = require("./logica.cjs");
const { sendMail } = require("./outlook.cjs");

// L'indirizzo si cambia solo provando il programma dai sorgenti, mai in quello installato
const ORIGIN = (!app.isPackaged && process.env.GR_ORIGIN) || "https://pro.grandroute.it";
const LOCAL = path.join(__dirname, "locale", "index.html");
const RETRY = 60_000;
const KEYS = "Control+Alt+Z";
const PREFS = { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false };

const WORDS = {
  it: { talk: "Parla con Zefiro", hide: "Nascondi", show: "Mostra", site: "Apri il gestionale", start: "Avvia con Windows", keys: "Scorciatoia Ctrl+Alt+Z", place: "Rimetti al suo posto", out: "Esci dall'account", quit: "Chiudi Zefiro", enter: "Entra", login: "Entra in Grand Route" },
  en: { talk: "Talk to Zefiro", hide: "Hide", show: "Show", site: "Open the dashboard", start: "Start with Windows", keys: "Shortcut Ctrl+Alt+Z", place: "Put back in place", out: "Sign out", quit: "Quit Zefiro", enter: "Sign in", login: "Sign in to Grand Route" },
};

let win = null;
let loginWin = null;
let workWin = null; // il gestionale in una finestra del programma: serve quando c'è un file da passargli
let tray = null;
let words = WORDS.it;
let box = null; // il quadrato dell'avatar: la finestra aperta gli cresce attorno
let open = false;
let large = false;
let keysOn = true;
let waiting = null; // perché si vede la pagina di riserva: "entra" oppure "rete"
let dragging = null;
let retryTimer = null;

// ---------- memoria del programma ----------
const file = () => path.join(app.getPath("userData"), "zefiro.json");
function readPlace() {
  try {
    const saved = JSON.parse(fs.readFileSync(file(), "utf8"));
    keysOn = saved.keys !== false;
    return Number.isFinite(saved.x) && Number.isFinite(saved.y) ? { x: saved.x, y: saved.y } : null;
  } catch {
    return null;
  }
}
function savePlace() {
  try {
    fs.writeFileSync(file(), JSON.stringify({ ...box, keys: keysOn }));
  } catch {
    // senza memoria riparte dall'angolo
  }
}

// ---------- posizione ----------
const areaOf = (b) => screen.getDisplayMatching({ ...b, width: BOX, height: BOX }).workArea;
// larghezza e altezza sempre scritte: con lo schermo ingrandito (125%, 150%) spostando soltanto, Windows cambia la misura
const applyBox = () => win?.setBounds({ ...box, width: BOX, height: BOX });
function setOpen(next, wide = false) {
  if (!win) return;
  open = next;
  large = next && wide;
  // grande, si comporta come una finestra qualsiasi: resta aperta cliccando altrove e può finire dietro alle altre
  win.setAlwaysOnTop(!large, "floating");
  win.setSkipTaskbar(!large);
  if (next) {
    win.setBounds(openBounds(box, areaOf(box), large));
    win.show();
    win.focus();
  } else applyBox();
}
function moveTo(next, save = true) {
  box = keepInside(next, areaOf(next));
  if (!open) applyBox();
  if (save) savePlace();
}
function stopDrag() {
  if (!dragging) return;
  clearInterval(dragging);
  dragging = null;
  moveTo(box);
}
function startDrag() {
  if (!win || dragging) return;
  const from = screen.getCursorScreenPoint();
  const start = { ...box };
  const until = Date.now() + 60_000; // se il rilascio del mouse si perde, non lo insegue per sempre
  dragging = setInterval(() => {
    const now = screen.getCursorScreenPoint();
    box = { x: Math.round(start.x + now.x - from.x), y: Math.round(start.y + now.y - from.y) };
    applyBox();
    if (Date.now() > until) stopDrag();
  }, 10);
}

// ---------- pagine ----------
function load() {
  waiting = null;
  clearTimeout(retryTimer);
  win?.loadURL(ORIGIN + HOME).catch(() => {}); // l'errore arriva in did-fail-load
}
function loadReserve(why) {
  if (!win) return;
  waiting = why;
  setOpen(false);
  win.loadFile(LOCAL, { query: { stato: why, lingua: words === WORDS.en ? "en" : "it" } }).catch(() => {});
  clearTimeout(retryTimer);
  if (why === "rete") retryTimer = setTimeout(load, RETRY);
}
const openPage = (target) => {
  const url = pageUrl(ORIGIN, target);
  if (url) void shell.openExternal(url);
};
function secure(contents) {
  contents.setWindowOpenHandler(({ url }) => {
    const out = externalUrl(url);
    if (out) void shell.openExternal(out);
    return { action: "deny" };
  });
}

function createWindow() {
  win = new BrowserWindow({
    ...box, width: BOX, height: BOX, title: "Zefiro", icon: path.join(__dirname, "assets", "icona.png"),
    transparent: true, backgroundColor: "#00000000", frame: false, hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    alwaysOnTop: true, skipTaskbar: true, show: false, webPreferences: { ...PREFS, backgroundThrottling: false },
  });
  win.setAlwaysOnTop(true, "floating");
  win.once("ready-to-show", () => win?.showInactive()); // compare senza togliere il posto a chi sta scrivendo
  win.on("blur", () => open && !large && win?.webContents.send("zefiro:open", false));
  win.on("closed", () => (win = null));

  const page = win.webContents;
  secure(page);
  // la finestra mostra solo la pagina di Zefiro: se il sito manda altrove (accesso, codice), si apre la finestra per entrare
  page.on("will-redirect", (event, url, _inPlace, isMain) => {
    if (!isMain || whereIs(ORIGIN, url) === "zefiro") return;
    event.preventDefault();
    loadReserve("entra");
  });
  page.on("will-navigate", (event, url) => {
    if (whereIs(ORIGIN, url) === "zefiro") return;
    event.preventDefault();
    const out = externalUrl(url);
    if (out) void shell.openExternal(out);
  });
  page.on("did-navigate", (_event, url, code) => {
    if (url.startsWith("file:")) return;
    if (code >= 400) loadReserve("rete");
    else if (whereIs(ORIGIN, url) !== "zefiro") loadReserve("entra");
  });
  page.on("did-fail-load", (_event, code, _text, _url, isMain) => {
    if (isMain && code !== -3) loadReserve("rete"); // -3: caricamento interrotto da noi
  });
  page.on("render-process-gone", () => { setOpen(false); setTimeout(load, 2000); });
  load();
}

// Una finestra normale con la pagina d'ingresso del sito: password e codice si scrivono solo lì
function openLogin() {
  if (loginWin) return loginWin.focus();
  loginWin = new BrowserWindow({ width: 480, height: 760, title: words.login, icon: path.join(__dirname, "assets", "icona.png"), autoHideMenuBar: true, backgroundColor: "#faf3e6", webPreferences: { ...PREFS, preload: undefined } });
  loginWin.removeMenu();
  secure(loginWin.webContents);
  loginWin.webContents.on("will-navigate", (event, url) => {
    if (whereIs(ORIGIN, url) !== "fuori") return;
    event.preventDefault();
    const out = externalUrl(url);
    if (out) void shell.openExternal(out);
  });
  const arrived = (_event, url) => {
    if (!["zefiro", "gestionale"].includes(whereIs(ORIGIN, url))) return;
    loginWin?.close();
    load();
  };
  loginWin.webContents.on("did-navigate", arrived);
  loginWin.webContents.on("did-navigate-in-page", arrived);
  loginWin.on("closed", () => (loginWin = null));
  loginWin.loadURL(ORIGIN + HOME).catch(() => {
    loginWin?.close();
    loadReserve("rete");
  });
}
// Il gestionale dentro al programma, con lo stesso accesso di Zefiro. Il file da lavorare lo passa la pagina stessa
// (src/lib/zefiroFile.ts): qui arriva solo l'indirizzo.
function openWork(target) {
  const url = pageUrl(ORIGIN, target);
  if (!url || whereIs(ORIGIN, url) !== "gestionale") return;
  if (!workWin) {
    const area = areaOf(box);
    workWin = new BrowserWindow({
      width: Math.min(1180, area.width - 40), height: Math.min(860, area.height - 40), title: "Grand Route", icon: path.join(__dirname, "assets", "icona.png"),
      autoHideMenuBar: true, backgroundColor: "#faf3e6", webPreferences: { ...PREFS, preload: undefined },
    });
    workWin.removeMenu();
    secure(workWin.webContents);
    workWin.webContents.on("will-navigate", (event, to) => {
      if (whereIs(ORIGIN, to) !== "fuori") return;
      event.preventDefault();
      const out = externalUrl(to);
      if (out) void shell.openExternal(out);
    });
    workWin.on("closed", () => (workWin = null));
  }
  workWin.show();
  workWin.focus();
  workWin.loadURL(url).catch(() => {});
}
const wake = () => (waiting === "entra" ? openLogin() : load());

// ---------- menu ----------
// All'inizio la lingua del computer; poi quella scelta sul sito, che la dice la pagina
function setLanguage(lang) {
  words = lang === "en" ? WORDS.en : WORDS.it;
  tray?.setContextMenu(menu());
}
function talk() {
  if (!win) return createWindow();
  win.show();
  if (open) win.focus(); // la finestra grande può essere rimasta dietro alle altre
  if (waiting) wake();
  else win.webContents.send("zefiro:open", true);
}
// Ctrl+Alt+Z da qualsiasi programma: apre Zefiro, e se è già davanti lo richiude
function shortcut() {
  if (open && win?.isFocused()) win.webContents.send("zefiro:open", false);
  else talk();
}
// false se un altro programma usa già quei tasti
function applyKeys() {
  globalShortcut.unregister(KEYS);
  return keysOn && globalShortcut.register(KEYS, shortcut);
}
function menu() {
  const visible = win?.isVisible() ?? false;
  const refresh = () => tray?.setContextMenu(menu());
  return Menu.buildFromTemplate([
    { label: waiting === "entra" ? words.enter : words.talk, click: talk },
    { label: visible ? words.hide : words.show, click: () => { if (visible) win?.hide(); else win?.showInactive(); refresh(); } },
    { label: words.site, click: () => openPage("/dashboard") },
    { type: "separator" },
    ...(process.platform === "win32"
      ? [{ label: words.start, type: "checkbox", checked: app.getLoginItemSettings().openAtLogin, click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }) }]
      : []),
    { label: words.keys, type: "checkbox", checked: globalShortcut.isRegistered(KEYS), click: (item) => { keysOn = item.checked; applyKeys(); savePlace(); refresh(); } },
    { label: words.place, click: () => moveTo(cornerOf(screen.getPrimaryDisplay().workArea)) },
    { type: "separator" },
    ...(waiting === "entra" ? [] : [{ label: words.out, click: async () => { workWin?.close(); await session.defaultSession.clearStorageData(); load(); } }]),
    { label: words.quit, click: () => app.quit() },
  ]);
}

// ---------- richieste della pagina ----------
// Solo dalla finestra di Zefiro e solo dalle due pagine previste
const LOCAL_URL = pathToFileURL(LOCAL).href;
const trusted = (event) => {
  const url = event.senderFrame?.url ?? "";
  return !!win && event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame && (whereIs(ORIGIN, url) === "zefiro" || url.split("?")[0] === LOCAL_URL);
};
ipcMain.handle("zefiro:place", (event) => (trusted(event) ? placement(box, areaOf(box)) : null));
ipcMain.handle("zefiro:open", (event, next, wide) => { if (trusted(event)) setOpen(next === true, wide === true); });
ipcMain.handle("zefiro:mail", (event, mail) => (trusted(event) ? sendMail(mail) : "no"));
ipcMain.on("zefiro:drag", (event, on) => { if (trusted(event)) { if (on) startDrag(); else stopDrag(); } });
ipcMain.on("zefiro:page", (event, target) => { if (trusted(event)) openPage(target); });
ipcMain.on("zefiro:work", (event, target) => { if (trusted(event)) openWork(target); });
ipcMain.on("zefiro:menu", (event) => { if (trusted(event)) menu().popup({ window: win }); });
ipcMain.on("zefiro:language", (event, lang) => { if (trusted(event)) setLanguage(lang); });
ipcMain.on("zefiro:wake", (event) => { if (trusted(event)) wake(); });
ipcMain.on("zefiro:notify", (event, n) => {
  if (!trusted(event) || !Notification.isSupported()) return;
  const note = new Notification({ title: n.title.slice(0, 80), body: n.body.slice(0, 200), icon: path.join(__dirname, "assets", "icona.png") });
  note.on("click", () => (n.path === HOME ? talk() : openPage(n.path)));
  note.show();
});

// ---------- avvio ----------
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId("it.grandroute.zefiro"); // senza, Windows non mostra le notifiche
  app.on("second-instance", talk); // aperto due volte: si mostra quello che c'è già
  app.on("window-all-closed", () => {}); // resta vicino all'orologio finché non lo si chiude
  app.on("will-quit", () => app.isReady() && globalShortcut.unregisterAll());
  app.whenReady().then(() => {
    // la pagina può solo copiare un testo: niente microfono, videocamera, posizione
    session.defaultSession.setPermissionRequestHandler((_contents, permission, done) => done(permission === "clipboard-sanitized-write"));
    session.defaultSession.setPermissionCheckHandler((_contents, permission) => permission === "clipboard-sanitized-write");
    session.defaultSession.setSpellCheckerEnabled(false); // scaricherebbe i dizionari da Google
    box = readPlace() ?? cornerOf(screen.getPrimaryDisplay().workArea);
    box = keepInside(box, areaOf(box));
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "assets", "icona.png")).resize({ width: 32, height: 32, quality: "best" }));
    tray.setToolTip("Zefiro · Grand Route");
    tray.on("click", talk);
    applyKeys();
    setLanguage(app.getLocale().startsWith("it") ? "it" : "en");
    createWindow();
    for (const event of ["show", "hide"]) win?.on(event, () => tray?.setContextMenu(menu()));
    // schermo staccato o cambiato: l'avatar torna dove si vede
    for (const event of ["display-removed", "display-metrics-changed"]) screen.on(event, () => moveTo(box, false));
  });
}
