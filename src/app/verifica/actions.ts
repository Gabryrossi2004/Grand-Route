"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PRO_LOGIN, CLIENT_LOGIN } from "@/lib/areas";

// «Esci e usa un altro account»: chiude la sessione e porta alla porta giusta
export async function leaveVerify(formData: FormData) {
  const door = String(formData.get("door") ?? "");
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(door === "client" ? CLIENT_LOGIN : PRO_LOGIN);
}
