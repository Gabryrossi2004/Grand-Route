import { knownAccountEmail } from "@/lib/knownAccount";
import ClientsEntry from "./ClientsEntry";

// Pagina d'ingresso dei clienti: se da questo dispositivo la persona si è già registrata o è già entrata,
// mostra subito «Accedi» con la sua email (cookie tecnico gr_account), altrimenti prima «Registrati».
export default async function ClientsPage() {
  return <ClientsEntry knownEmail={await knownAccountEmail()} />;
}
