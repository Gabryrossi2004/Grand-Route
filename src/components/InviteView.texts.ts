import { defineTexts } from "@/lib/i18n/texts";

// Testi di «Invita un collega» (InviteView, InviteShare, stati degli inviti). Inglese: docs/i18n/GLOSSARIO-EN.md
export const INVITE_TEXTS = defineTexts({
  metaTitle: { it: "Invita un collega", en: "Invite a colleague" },
  back: { it: "Home", en: "Home" },
  eyebrow: { it: "Sconto sul piano", en: "Plan discount" },
  title: { it: "Invita un collega", en: "Invite a colleague" },
  introA: {
    it: "Per ogni collega che arriva dal tuo link, quando è verificato e ha iniziato a lavorare su Grand Route, ",
    en: "For every colleague who joins through your link, once they're verified and have started working on Grand Route, ",
  },
  introB: { it: "−{pct}% per {months} mesi", en: "{pct}% off for {months} months" },
  introC: {
    it: " a te e a lui. Lo sconto si applicherà quando partiranno i piani a pagamento.",
    en: " for both of you. The discount will apply once paid plans start.",
  },
  needsMigration: {
    it: "Per usare gli inviti serve l'aggiornamento del database (migrazione 0074, in Supabase → SQL Editor).",
    en: "Invitations need a database update (migration 0074, in Supabase → SQL Editor).",
  },
  invitedBy: { it: "Sei stato invitato da {name}.", en: "You were invited by {name}." },
  invitedActive: {
    it: "Il tuo sconto di benvenuto è maturato: −{pct}% per {months} mesi.",
    en: "Your welcome discount is now active: {pct}% off for {months} months.",
  },
  invitedInvalid: {
    it: "L'invito non conta perché avete la stessa partita IVA.",
    en: "The invitation doesn't count because you share the same VAT number.",
  },
  invitedPending: {
    it: "Avrai −{pct}% per {months} mesi quando il tuo profilo sarà verificato e avrai iniziato a lavorare (un viaggio, un ordine o una collaborazione).",
    en: "You'll get {pct}% off for {months} months once your profile is verified and you've started working (a trip, an order or a partnership).",
  },
  yourLink: { it: "Il tuo link", en: "Your link" },
  invited: { it: "invitati", en: "invited" },
  active: { it: "attivi", en: "active" },
  banked: { it: "mesi di −{pct}% maturati", en: "months at {pct}% off earned" },
  whoInvited: { it: "Chi hai invitato", en: "Who you've invited" },
  noInvites: {
    it: "Nessun invito per ora. Il tuo link è pronto da mandare a un collega.",
    en: "No invitations yet. Your link is ready to send to a colleague.",
  },
  registeredOn: { it: "Registrato il {date}", en: "Signed up on {date}" },
  howTitle: { it: "Come funziona", en: "How it works" },
  how1: {
    it: "Il collega si registra da questo link come professionista.",
    en: "Your colleague signs up as a professional through this link.",
  },
  how2a: { it: "L'invito diventa ", en: "The invitation becomes " },
  how2b: { it: "attivo", en: "active" },
  how2c: {
    it: " quando il nostro team ha verificato il suo profilo e lui ha iniziato a lavorare: un viaggio creato, un ordine o una collaborazione accettata.",
    en: " once our team has verified their profile and they've started working: a trip created, an order, or an accepted partnership.",
  },
  how3: {
    it: "Ogni invito attivo vale {months} mesi di −{pct}% (fino a {max} mesi accumulati). Il totale degli sconti, insieme a quello dei viaggi verificati, non supera il 40%.",
    en: "Each active invitation is worth {months} months at {pct}% off (up to {max} months in total). All discounts combined, including the one for verified trips, never exceed 40%.",
  },
  how4: {
    it: "Gli inviti tra due attività con la stessa partita IVA non contano, e chi li usa per abuso perde lo sconto.",
    en: "Invitations between two businesses with the same VAT number don't count, and anyone who abuses them loses the discount.",
  },
  // Stati
  st_registrato: { it: "Registrato", en: "Signed up" },
  st_registrato_hint: { it: "Aspetta la verifica del nostro team.", en: "Waiting for our team to verify them." },
  st_verificato: { it: "Verificato", en: "Verified" },
  st_verificato_hint: {
    it: "Manca che inizi a lavorare su Grand Route (un viaggio, un ordine o una collaborazione).",
    en: "They still need to start working on Grand Route (a trip, an order or a partnership).",
  },
  st_attivo: { it: "Attivo", en: "Active" },
  st_attivo_hint: { it: "Lo sconto è maturato.", en: "The discount has been earned." },
  st_non_valido: { it: "Non valido", en: "Not valid" },
  st_non_valido_hint: { it: "Stessa partita IVA: l'invito non conta.", en: "Same VAT number: the invitation doesn't count." },
  // InviteShare
  linkLabel: { it: "Il tuo link d'invito", en: "Your invitation link" },
  copied: { it: "Copiato!", en: "Copied!" },
  copy: { it: "Copia il link", en: "Copy link" },
  mailSubject: { it: "Ti invito su Grand Route", en: "Join me on Grand Route" },
  message: {
    it: "Ti invito su Grand Route, il gestionale per chi lavora nel turismo (agenzie, guide, autisti, strutture). Registrati da questo link e avrai uno sconto di benvenuto: {link}",
    en: "Join me on Grand Route, the workspace for people who work in travel (agencies, guides, drivers, accommodation). Sign up through this link and you'll get a welcome discount: {link}",
  },
});
