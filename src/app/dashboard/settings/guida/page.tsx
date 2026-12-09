import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { getProTexts } from "@/lib/i18n/server";
import { defineTexts } from "@/lib/i18n/texts";
import { sections as sectionsIt } from "./sections.it";
import { sections as sectionsEn } from "./sections.en";

const GUIDE_TEXTS = defineTexts({
  title: { it: "Guida all'uso del gestionale", en: "User guide" },
  settings: { it: "Impostazioni", en: "Settings" },
  intro: {
    it: "Una spiegazione passo per passo, pensata per chi parte da zero: dalla configurazione iniziale fino al link che arriva al cliente, e poi l'assistente Zefiro, l'Atlante, l'Operativo e gli strumenti per i clienti.",
    en: "A step-by-step explanation for complete beginners: from the initial setup to the link your client receives, and then the Zefiro assistant, the Atlas, Operations and the tools for clients.",
  },
  contents: { it: "Indice", en: "Contents" },
  outro: {
    it: "Hai ancora dubbi su qualcosa? Questa guida si aggiorna insieme al gestionale: se manca una spiegazione, segnalacelo.",
    en: "Still unsure about something? This guide is updated along with the software: if an explanation is missing, let us know.",
  },
});

export async function generateMetadata() {
  const { t } = await getProTexts(GUIDE_TEXTS);
  return { title: t("title") };
}

export default async function GuidaPage() {
  const { t, lang } = await getProTexts(GUIDE_TEXTS);
  const sections = lang === "en" ? sectionsEn : sectionsIt;
  return (
    <div className="mx-auto max-w-5xl pb-16">
      <Link
        href="/dashboard/settings"
        className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={14} /> {t("settings")}
      </Link>

      <h1 className="mb-2 text-3xl font-medium tracking-tight text-gr-primary">
        {t("title")}
      </h1>
      <p className="mb-8 pl-4 text-base text-slate-500">
        {t("intro")}
      </p>

      <nav className="mb-10 rounded-2xl border border-gr-line bg-white p-6">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{t("contents")}</p>
        <ol className="grid gap-2 text-base sm:grid-cols-2">
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className="text-gr-primary hover:underline">
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex flex-col gap-14">
        {sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-20">
            <h2 className="mb-2 text-2xl font-semibold text-slate-900">{section.title}</h2>
            {section.intro && <p className="mb-6 text-base leading-relaxed text-slate-600">{section.intro}</p>}

            <div className="flex flex-col gap-10 border-l-2 border-gr-sand pl-6">
              {section.steps.map((step) => (
                <div key={step.id} id={step.id} className="scroll-mt-20">
                  <h3 className="mb-2 text-lg font-semibold text-slate-800">{step.title}</h3>
                  <p className="mb-4 text-base leading-relaxed text-slate-600">{step.body}</p>
                  {step.images && step.images.length > 0 && (
                    <div className={step.images.length > 1 ? "grid gap-4 sm:grid-cols-2" : ""}>
                      {step.images.map((image) => (
                        <figure
                          key={image.src}
                          className="overflow-hidden rounded-xl border border-gr-line bg-slate-50 shadow-sm"
                        >
                          <Image
                            src={image.src}
                            alt={image.caption}
                            width={1024}
                            height={700}
                            className="w-full"
                            sizes="(max-width: 768px) 100vw, 900px"
                          />
                          <figcaption className="border-t border-gr-line bg-white px-3 py-2.5 text-sm text-slate-500">
                            {image.caption}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-14 rounded-2xl border border-gr-line bg-gradient-to-b from-white to-[#faf7ec] p-6 text-center">
        <p className="text-base text-slate-600">
          {t("outro")}
        </p>
      </div>
    </div>
  );
}
