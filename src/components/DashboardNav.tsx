"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Settings, X } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { NAV_TEXTS, type NavTextKey } from "./DashboardNav.texts";

// label e hint sono chiavi dei testi (DashboardNav.texts.ts); id = chiave per l'ordine personale del menu
// also = altre pagine che appartengono alla stessa voce (schede nella stessa pagina): la voce resta evidenziata
type NavLink = { href: string; label: string; hint?: string; id?: string; also?: string[] };
type NavGroup = { label: string; children: NavLink[]; account?: boolean; id?: string };
type NavItem = NavLink | NavGroup;

const navItems: NavItem[] = [
  { href: "/dashboard", label: "home", id: "home" },
  { href: "/dashboard/trips", label: "trips", id: "viaggi" },
  { href: "/dashboard/operativo", label: "ops", id: "operativo" },
  {
    label: "messages",
    id: "messaggi",
    children: [
      { href: "/dashboard/messages", label: "clientMessages" },
      { href: "/dashboard/posta", label: "partnerMail" },
    ],
  },
  {
    label: "contacts",
    id: "anagrafiche",
    children: [
      { href: "/dashboard/clients", label: "clients" },
      { href: "/dashboard/suppliers", label: "suppliers" },
      { href: "/dashboard/ordini", label: "orders" },
    ],
  },
  {
    label: "resources",
    id: "risorse",
    children: [
      { href: "/dashboard/mappamondo", label: "atlas", hint: "atlasHint" },
      { href: "/dashboard/library", label: "library", hint: "libraryHint" },
    ],
  },
  // «Partner» (la rete dei professionisti) è la prima voce della Community, in evidenza
  {
    label: "community",
    id: "community",
    children: [
      { href: "/rete", label: "partners", hint: "partnersHint" },
      { href: "/dashboard/community", label: "board", hint: "boardHint" },
    ],
  },
  // Menu personale a destra: impostazioni, guida e uscita (logo e nome dell'agenzia restano a sinistra nell'intestazione)
  {
    label: "account",
    account: true,
    children: [
      { href: "/dashboard/settings", label: "settings" },
      { href: "/dashboard/settings#funzioni", label: "features", hint: "featuresHint" },
      { href: "/dashboard/settings/personalizza", label: "lookAndFeel", hint: "lookAndFeelHint" },
      { href: "/dashboard/settings#notifiche", label: "notifications", hint: "notificationsHint" },
      { href: "/dashboard/team", label: "team", hint: "teamHint", also: ["/dashboard/interni"] },
      { href: "/dashboard/registro", label: "changeLog", hint: "changeLogHint" },
      { href: "/dashboard/sconto", label: "routeDiscount", hint: "routeDiscountHint", also: ["/dashboard/invita"] },
      { href: "/dashboard/settings/guida", label: "guide" },
      { href: "/sicurezza", label: "security", hint: "securityHint" },
      { href: "/dashboard/domande", label: "questions", hint: "questionsHint" },
      { href: "/dashboard?giro=1", label: "tour", hint: "tourHint" },
    ],
  },
];

function CountBadge({ count }: { count: number }) {
  return (
    <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gr-accent px-1 text-xs font-bold text-gr-primary-dark">
      {count}
    </span>
  );
}

const isGroup = (item: NavItem): item is NavGroup => "children" in item;

export type NavTeam = { isMember: boolean; isTitolare: boolean; accountMode: "individuale" | "azienda" };

// Voci nascoste secondo l'account: la Team solo ai titolari di un account aziendale; rete Partner, Posta,
// ordini ai fornitori per ora solo al fondatore (fase 2); Sconto Rotta e inviti solo ai titolari
// (dentro la pagina l'invito dei colleghi lo vede solo chi ha aperto l'account).
function hiddenFor(team: NavTeam): Set<string> {
  const hidden = new Set<string>();
  // «Team e reparti»: schede Team (titolari) e Reparti e smistamento (tutti), solo con un account aziendale
  if (team.accountMode !== "azienda") hidden.add("/dashboard/team");
  if (!(team.isTitolare && team.accountMode === "azienda")) hidden.add("/dashboard/registro");
  if (!team.isTitolare) hidden.add("/dashboard/sconto");
  return hidden;
}

// "Home" è attiva solo sulla pagina esatta (le altre voci iniziano con /dashboard).
function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
}
const linkActive = (pathname: string, c: NavLink) => isActive(pathname, c.href) || Boolean(c.also?.some((p) => pathname.startsWith(p)));

const linkBase = "whitespace-nowrap border-b-2 px-3 py-1.5 font-medium transition";
const linkOn = "border-gr-accent text-gr-primary";
const linkOff = "border-transparent text-gr-muted-2 hover:text-gr-primary";

// Su computer: voci in linea, con "Anagrafiche" che apre un sottomenù.
// Su telefono: un solo pulsante menù che apre un elenco a tutta larghezza,
// con voci grandi e facili da toccare (niente più scorrimento orizzontale).
export default function DashboardNav({
  signOut,
  unreadMessages = 0,
  ordersTodo = 0,
  mailUnread = 0,
  helpUnseen = 0,
  helpWaiting = 0,
  isAdmin = false,
  team = { isMember: false, isTitolare: true, accountMode: "individuale" },
  hiddenModuleHrefs = [],
  menuOrder,
}: {
  signOut: () => Promise<void> | void;
  unreadMessages?: number;
  ordersTodo?: number;
  mailUnread?: number;
  helpUnseen?: number;
  helpWaiting?: number;
  isAdmin?: boolean;
  team?: NavTeam;
  // pagine delle funzioni spente in Impostazioni → Funzioni del gestionale
  hiddenModuleHrefs?: string[];
  // ordine personale delle voci (Impostazioni → Il tuo gestionale); Account resta sempre in fondo
  menuOrder?: string[];
}) {
  // Contatore accanto a una voce (messaggi dei clienti, ordini e fatture dei fornitori da guardare)
  const COUNTS: Record<string, number> = {
    "/dashboard/messages": unreadMessages,
    "/dashboard/ordini": ordersTodo,
    "/dashboard/posta": mailUnread,
    "/dashboard/domande": helpUnseen,
    "/dashboard/admin": helpWaiting,
  };
  const countFor = (href: string) => COUNTS[href] ?? 0;
  const t = useTexts(NAV_TEXTS);
  const pathname = usePathname();
  // Gli amministratori hanno una voce in più nel menu Account
  const hidden = hiddenFor(team);
  // Funzioni spente dall'agenzia: la voce sparisce, ma torna se c'è qualcosa da leggere (es. un ordine o una posta
  // arrivati lo stesso), così nessun avviso resta senza una porta per aprirlo.
  for (const href of hiddenModuleHrefs) if (countFor(href) === 0) hidden.add(href);
  const items: NavItem[] = (
    isAdmin
      ? navItems.map((item) =>
          isGroup(item) && item.account ? { ...item, children: [{ href: "/dashboard/admin", label: "admin" }, ...item.children] } : item,
        )
      : navItems
  )
    .map((item) => (isGroup(item) ? { ...item, children: item.children.filter((c) => !hidden.has(c.href)) } : item))
    // chi non è titolare vede solo la scheda «Reparti e smistamento»: la voce porta direttamente lì
    .map((item) => (isGroup(item) && !team.isTitolare ? { ...item, children: item.children.map((c) => (c.href === "/dashboard/team" ? { ...c, href: "/dashboard/interni" } : c)) } : item))
    .filter((item) => (isGroup(item) ? item.children.length > 0 : !hidden.has(item.href)))
    .map((item, i) => ({ item, i, rank: rankOf(item, i, menuOrder) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map(({ item }) => localize(item, t));
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const groupOpen = openGroup !== null;
  const [mobileOpen, setMobileOpen] = useState(false);
  // Telefono: una sola sezione aperta alla volta (a tendina); all'apertura del menù si apre quella della pagina in cui sei
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const activeGroupLabel = (items.find((it) => isGroup(it) && it.children.some((c) => linkActive(pathname, c))) as NavGroup | undefined)?.label ?? null;
  const wrapRef = useRef<HTMLDivElement>(null);

  // Chiude i menù quando si cambia pagina (durante il disegno, senza un giro in più)
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpenGroup(null);
    setMobileOpen(false);
  }

  // Chiude con Esc o toccando fuori
  useEffect(() => {
    if (!groupOpen && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [groupOpen, mobileOpen]);

  return (
    <div ref={wrapRef} data-tour="nav" className="relative text-sm">
      {/* Computer */}
      <nav className="hidden items-center gap-1 xl:flex" aria-label={t("mainMenu")}>
        {items.map((item) => {
          if (isGroup(item)) {
            const active = item.children.some((c) => linkActive(pathname, c));
            const open = openGroup === item.label;
            return (
              <div key={item.label} className={`relative ${item.account ? "ml-2 border-l border-gr-line pl-2" : ""}`}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={() => setOpenGroup(open ? null : item.label)}
                  className={`${linkBase} inline-flex items-center gap-1 ${active ? linkOn : linkOff}`}
                >
                  {item.account && <Settings size={15} aria-hidden />}
                  {item.label}
                  {item.children.some((c) => countFor(c.href) > 0) && <CountBadge count={item.children.reduce((sum, c) => sum + countFor(c.href), 0)} />}
                  <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
                </button>
                {open && (
                  <div
                    role="menu"
                    className={`absolute ${item.account ? "right-0" : "left-0"} top-full z-30 mt-2 min-w-44 max-w-80 overflow-hidden rounded-2xl border border-gr-line bg-gr-cream p-1.5 shadow-lg`}
                  >
                    {item.children.map((child) => {
                      const childActive = linkActive(pathname, child);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          role="menuitem"
                          aria-current={childActive ? "page" : undefined}
                          className={`block whitespace-normal rounded-xl px-3 py-2 font-medium transition hover:bg-gr-sand-2 ${child.hint ? "min-w-64" : ""} ${
                            childActive ? "bg-gr-sand-2 text-gr-primary" : "text-gr-muted-2"
                          }`}
                        >
                          <span className={child.href === "/rete" ? "font-semibold text-gr-primary" : undefined}>{child.label}</span>
                          {countFor(child.href) > 0 && <CountBadge count={countFor(child.href)} />}
                          {child.hint && <span className="mt-0.5 block text-xs font-normal text-[#8a7a5e]">{child.hint}</span>}
                        </Link>
                      );
                    })}
                    {item.account && (
                      <form action={signOut} className="mt-1 border-t border-gr-line pt-1">
                        <button type="submit" role="menuitem" className="block w-full rounded-xl px-3 py-2 text-left font-medium text-gr-muted transition hover:bg-gr-sand-2">
                          {t("logout")}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          }
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`${linkBase} ${active ? linkOn : linkOff}`}
            >
              {item.label}
              {countFor(item.href) > 0 && <CountBadge count={countFor(item.href)} />}
            </Link>
          );
        })}
      </nav>

      {/* Telefono */}
      <button
        type="button"
        aria-label={mobileOpen ? t("closeMenu") : t("openMenu")}
        aria-expanded={mobileOpen}
        onClick={() => {
          setMobileGroup(activeGroupLabel);
          setMobileOpen((v) => !v);
        }}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-gr-line bg-white/70 text-gr-primary transition hover:bg-white xl:hidden"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      {mobileOpen && (
        <nav
          aria-label={t("mainMenu")}
          className="absolute right-0 top-full z-30 mt-2 max-h-[calc(100dvh-5.5rem)] w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-gr-line bg-gr-cream p-2 shadow-xl xl:hidden"
        >
          {items.map((item) => {
            if (isGroup(item)) {
              const open = mobileGroup === item.label;
              const groupActive = item.children.some((c) => linkActive(pathname, c));
              const total = item.children.reduce((sum, c) => sum + countFor(c.href), 0);
              return (
                <div key={item.label} className="mt-0.5">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setMobileGroup(open ? null : item.label)}
                    className={`flex w-full items-center gap-1 rounded-xl px-3 py-3 text-left text-base font-medium ${groupActive ? "text-gr-primary" : "text-gr-muted-2"} ${open ? "bg-gr-sand-2/60" : ""}`}
                  >
                    {item.account && <Settings size={16} aria-hidden className="mr-1" />}
                    <span className="flex-1">{item.label}</span>
                    {!open && total > 0 && <CountBadge count={total} />}
                    <ChevronDown size={18} aria-hidden className={`ml-1 shrink-0 text-gr-muted-3 transition ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && (
                    <div className="pb-1">
                      {item.children.map((child) => {
                        const active = linkActive(pathname, child);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            aria-current={active ? "page" : undefined}
                            className={`block rounded-xl py-2.5 pl-8 pr-3 text-[15px] font-medium ${
                              active ? "bg-gr-sand-2 text-gr-primary" : "text-gr-muted-2"
                            }`}
                          >
                            {child.label}
                            {countFor(child.href) > 0 && <CountBadge count={countFor(child.href)} />}
                            {child.hint && <span className="block text-xs font-normal text-[#8a7a5e]">{child.hint}</span>}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-xl px-3 py-3 text-base font-medium ${
                  active ? "bg-gr-sand-2 text-gr-primary" : "text-gr-muted-2"
                }`}
              >
                {item.label}
                {countFor(item.href) > 0 && <CountBadge count={countFor(item.href)} />}
              </Link>
            );
          })}
          <form action={signOut} className="mt-1 border-t border-gr-line pt-1">
            <button type="submit" className="block w-full rounded-xl px-3 py-3 text-left text-base font-medium text-gr-muted">
              {t("logout")}
            </button>
          </form>
        </nav>
      )}
    </div>
  );
}

// Posizione di una voce secondo l'ordine personale; le voci non spostabili (Account) restano in fondo
function rankOf(item: NavItem, index: number, order?: string[]) {
  if (isGroup(item) && item.account) return 1000;
  if (!order?.length) return index;
  const pos = item.id ? order.indexOf(item.id) : -1;
  return pos === -1 ? 500 + index : pos;
}

// Etichette e suggerimenti nella lingua di chi usa il gestionale
function localize(item: NavItem, t: (key: NavTextKey) => string): NavItem {
  const link = (l: NavLink): NavLink => ({ ...l, label: t(l.label as NavTextKey), hint: l.hint ? t(l.hint as NavTextKey) : undefined });
  return isGroup(item) ? { ...item, label: t(item.label as NavTextKey), children: item.children.map(link) } : link(item);
}
