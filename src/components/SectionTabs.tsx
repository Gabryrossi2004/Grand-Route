import Link from "next/link";

// Schede in cima a una pagina che ne raggruppa più di una sotto un'unica voce del menu
// (es. «Team e reparti»: Team | Reparti e smistamento). Le pagine restano separate, qui si passa dall'una all'altra.
// Schede di «Team e reparti»: il Registro delle modifiche lo vedono solo i titolari
export function teamTabs(tt: (k: "team" | "departments" | "log") => string, showLog: boolean) {
  return [
    { href: "/dashboard/team", label: tt("team") },
    { href: "/dashboard/interni", label: tt("departments") },
    ...(showLog ? [{ href: "/dashboard/registro", label: tt("log") }] : []),
  ];
}

export default function SectionTabs({ tabs, current, label }: { tabs: { href: string; label: string }[]; current: string; label: string }) {
  if (tabs.length < 2) return null;
  return (
    <nav aria-label={label} className="mx-auto mb-6 flex max-w-3xl gap-1 overflow-x-auto border-b border-gr-line">
      {tabs.map((tab) => {
        const on = tab.href === current;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={on ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              on ? "border-gr-accent text-gr-primary" : "border-transparent text-slate-500 hover:text-gr-primary"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
