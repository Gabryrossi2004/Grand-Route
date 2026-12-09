"use client";

import Zefiro from "@/components/Zefiro";
import { useTexts } from "@/components/I18nProvider";
import { NEW_TRIP_TEXTS } from "./newTrip.texts";

// Domande dell'AI all'agente prima di generare l'itinerario: si risponde (anche
// solo a qualcuna) e si preme di nuovo il pulsante di generazione.
export default function AiQuestions({
  questions,
  answers,
  onChange,
}: {
  questions: string[];
  answers: string[];
  onChange: (index: number, value: string) => void;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  return (
    <div className="rounded-lg border border-gr-accent/60 bg-gr-cream/70 p-4">
      <div className="mb-3 flex items-center gap-3">
        <Zefiro size={64} state="thinking" className="shrink-0" />
        <p className="text-sm font-semibold text-gr-primary">{t("questionsTitle")}</p>
      </div>
      <p className="mb-3 text-xs text-slate-600">
        {t("questionsHint")}
      </p>
      <div className="flex flex-col gap-3">
        {questions.map((question, index) => (
          <div key={index}>
            <label htmlFor={`ai_answer_${index}`} className="mb-1 block text-sm font-medium text-slate-800">
              {question}
            </label>
            <textarea
              id={`ai_answer_${index}`}
              rows={2}
              value={answers[index] ?? ""}
              onChange={(e) => onChange(index, e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function formatClarifications(questions: string[], answers: string[]) {
  return questions
    .map((question, index) => `Domanda: ${question}\nRisposta: ${answers[index]?.trim() || "(nessuna risposta: usa l'ipotesi più ragionevole)"}`)
    .join("\n\n");
}
