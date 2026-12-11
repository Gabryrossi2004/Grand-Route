// Rigenera src/lib/helpGuideText.ts (il manuale su cui Zefiro risponde alle domande) dalla Guida all'uso italiana,
// così Zefiro sa sempre le stesse cose che sono scritte nella guida.
// Uso: npx tsx scripts/build-help-text.tsx
import { writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { sections } from "../src/app/dashboard/settings/guida/sections.it";

const decode = (s: string) =>
  s
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/(p|li|div)>/g, "\n")
    .replace(/<li>/g, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;|&apos;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const parts: string[] = [];
for (const section of sections) {
  parts.push(`## ${section.title}\n${section.intro ?? ""}`.trim());
  for (const step of section.steps) {
    const body = decode(renderToStaticMarkup(<>{step.body}</>));
    parts.push(`## ${step.title}\n${body}`);
  }
}
const text = parts.join("\n\n") + "\n";

writeFileSync(
  "src/lib/helpGuideText.ts",
  `// Testo della «Guida all'uso» (src/app/dashboard/settings/guida/sections.it.tsx), in forma semplice:
// è il manuale su cui Zefiro risponde alle domande sul funzionamento di Grand Route.
// NON modificarlo a mano: si rigenera dalla guida con  npx tsx scripts/build-help-text.tsx
export const HELP_GUIDE_TEXT = ${JSON.stringify(text)};
`,
);
console.log(`helpGuideText.ts: ${parts.length} parti, ${text.length} caratteri`);
