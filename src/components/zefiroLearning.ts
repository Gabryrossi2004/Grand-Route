"use client";

import { useEffect, useSyncExternalStore } from "react";
import { applyPhrases, habitOf, lessonFrom, missed, NOTHING_LEARNED, type Learned, type MailStyle, type MailLang, type Phrase } from "@/lib/zefiroLearn";
import type { CommandResult } from "@/lib/zefiroTypes";

// Zefiro impara mentre lo si usa: la barra del sito e quella sul computer condividono questo. Sta fuori dai componenti perché
// dopo una risposta la barra spesso si chiude, e la domanda «intendevi questo?» deve restare per quando si riapre.
const FRESH = 2 * 60_000;
const WHERE = "/dashboard/impara";
type State = { learned: Learned; lesson: Phrase | null; told: "saved" | "name" | "error" | null; notice: boolean };
let state: State = { learned: NOTHING_LEARNED, lesson: null, told: null, notice: false };
let failed: { text: string; ai: boolean; at: number } | null = null;
const refused = new Set<string>();
const listeners = new Set<() => void>();
const set = (change: Partial<State>) => {
  state = { ...state, ...change };
  listeners.forEach((tell) => tell());
};
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

const post = async (body: Record<string, string>): Promise<{ saved: boolean; why?: string }> => {
  try {
    const answer = await fetch(WHERE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true });
    return answer.ok && !answer.redirected ? await answer.json() : { saved: false };
  } catch {
    return { saved: false };
  }
};
async function reload() {
  try {
    const answer = await fetch(WHERE, { cache: "no-store" });
    if (answer.ok && !answer.redirected) set({ learned: (await answer.json()) as Learned });
  } catch {} // senza rete Zefiro funziona lo stesso
}

export const refreshLearning = () => void reload();

/** La frase come Zefiro l'ha imparata, o null se la capisce da sé. */
export const readLearned = (text: string) => applyPhrases(text, state.learned.phrases);

/** Com'è andata: «text» è la frase come l'ha letta Zefiro. Le pagine si aprono senza il server: per quelle non c'è risultato. */
export function tellOutcome(text: string, result: CommandResult | null) {
  if (state.told) set({ told: null });
  if (!state.learned.on) return;
  const miss = result && missed(result);
  if (miss) {
    failed = { text, ai: miss === "ai", at: Date.now() };
    return set({ lesson: null, notice: state.notice || state.learned.share === "new" });
  }
  if (result?.kind === "none") return;
  const before = failed;
  failed = null;
  const lesson = before && Date.now() - before.at < FRESH ? lessonFrom(before, text) : null;
  set({ lesson: lesson && !refused.has(lesson.when) ? lesson : null });
  if (habitOf(text)) void post({ habit: text });
}

export async function answerLesson(yes: boolean) {
  const lesson = state.lesson;
  if (!lesson) return;
  set({ lesson: null });
  if (!yes) return void refused.add(lesson.when);
  const { saved, why } = await post(lesson);
  if (!saved) return set({ told: why === "name" ? "name" : "error" });
  // vale da subito: la rilettura dal server può arrivare dopo la prossima domanda
  set({ told: "saved", learned: { ...state.learned, phrases: [lesson, ...state.learned.phrases] } });
  await reload();
}
export const setShare = (share: Learned["share"]) => set({ learned: { ...state.learned, share } });
export const closeNotice = () => set({ notice: false });
export const learnMail = async (lang: MailLang, style: MailStyle) => state.learned.on && Object.keys(style).length > 0 && (await post({ lang, ...style })).saved;

export function useLearning(): State {
  // a ogni apertura si rilegge: sullo stesso computer può essere entrata un'altra persona
  useEffect(() => {
    void reload();
  }, []);
  return useSyncExternalStore(subscribe, () => state, () => state);
}
