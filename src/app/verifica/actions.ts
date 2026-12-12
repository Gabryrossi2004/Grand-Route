"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PRO_LOGIN, CLIENT_LOGIN } from "@/lib/areas";
import { finishLogin, isProByMeta, type LoginDoor, type LoginOutcome } from "@/lib/loginFinish";

// «Esci e usa un altro account»: chiude la sessione e porta alla porta giusta
export async function leaveVerify(formData: FormData) {
  const door = String(formData.get("door") ?? "");
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(door === "client" ? CLIENT_LOGIN : PRO_LOGIN);
}

// Dopo il codice accettato (qui o in «Sicurezza» quando il secondo passaggio è obbligatorio): gli ultimi passi dell'accesso,
// che leggono i dati dell'account e prima del codice non potrebbero (regola del database, migrazione 0097).
// Restituisce la pagina dove andare, oppure l'errore (es. porta sbagliata: in quel caso la sessione è già chiusa).
export async function completeLogin(door: string, next: string): Promise<LoginOutcome> {
  const supabase = await createClient();
  let area: LoginDoor;
  if (door === "pro" || door === "client") area = door;
  else {
    // porta sconosciuta (pagina aperta a mano): si decide dai dati del token, come afterVerifyPath
    const { data } = await supabase.auth.getClaims();
    area = isProByMeta(data?.claims?.user_metadata) ? "pro" : "client";
  }
  return finishLogin(supabase, area, next);
}
