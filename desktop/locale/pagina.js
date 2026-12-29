// Pagina di riserva dentro al programma: si vede quando bisogna entrare o quando manca internet.
const query = new URLSearchParams(location.search);
const en = query.get("lingua") === "en";
const offline = query.get("stato") === "rete";
document.documentElement.lang = en ? "en" : "it";
document.getElementById("testo").textContent = offline ? (en ? "No connection" : "Non c'è rete") : en ? "Sign in" : "Clicca per entrare";

const desktop = window.grandRouteDesktop;
const zefiro = document.getElementById("zefiro");
zefiro.title = offline ? (en ? "I'll try again by myself in a minute. Click to try now." : "Riprovo da solo tra un minuto. Clicca per riprovare adesso.") : "";
let press = null;
zefiro.addEventListener("pointerdown", (event) => {
  if (event.button > 0) return;
  zefiro.setPointerCapture(event.pointerId);
  press = { x: event.screenX, y: event.screenY, moved: false };
});
zefiro.addEventListener("pointermove", (event) => {
  if (!press || press.moved || Math.hypot(event.screenX - press.x, event.screenY - press.y) <= 5) return;
  press.moved = true;
  desktop.dragStart();
});
zefiro.addEventListener("pointerup", () => {
  if (press?.moved) desktop.dragEnd();
  else if (press) desktop.wake();
  press = null;
});
zefiro.addEventListener("pointercancel", () => {
  if (press?.moved) desktop.dragEnd();
  press = null;
});
zefiro.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") desktop.wake();
});
document.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  desktop.showMenu();
});
