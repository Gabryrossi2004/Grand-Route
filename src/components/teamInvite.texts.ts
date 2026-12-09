import { defineTexts } from "@/lib/i18n/texts";

// Pagina del link d'invito nel team dell'agenzia
export const TEAM_INVITE_TEXTS = defineTexts({
  meta: { it: "Invito nel team", en: "Team invitation" },
  title: { it: "Invito nel team", en: "Team invitation" },
  invites: { it: "{agency} ti invita nel team", en: "{agency} invites you to join the team" },
  role: {
    it: "Ruolo: <b>{role}</b>. Vedrai e potrai lavorare su viaggi, clienti, fornitori e pagamenti dell’agenzia.",
    en: "Role: <b>{role}</b>. You’ll be able to see and work on the agency’s trips, clients, suppliers and payments.",
  },
  signedInAs: { it: "Sei collegato come <b>{email}</b>.", en: "You’re signed in as <b>{email}</b>." },
  notYou: { it: "Non sei tu? Esci", en: "Not you? Sign out" },
  haveAccount: { it: "Hai già un account?", en: "Already have an account?" },
  signIn: { it: "Accedi", en: "Sign in" },
  checkEmail: { it: "Controlla la tua email", en: "Check your email" },
  sentA: { it: "Ti abbiamo mandato un link di conferma a {email}. Dopo averlo aperto,", en: "We’ve sent a confirmation link to {email}. Once you’ve opened it," },
  sentLink: { it: "accedi", en: "sign in" },
  sentB: { it: "con la tua email e la password: entrerai direttamente nel team.", en: "with your email and password: you’ll go straight into the team." },
  email: { it: "Email", en: "Email" },
  fullName: { it: "Nome e cognome", en: "Full name" },
  choosePassword: { it: "Scegli una password", en: "Choose a password" },
  acceptA: { it: "Ho letto e accetto i", en: "I have read and accept the" },
  terms: { it: "Termini di Servizio", en: "Terms of Service" },
  and: { it: "e l’", en: "and the" },
  privacy: { it: "Informativa sulla Privacy", en: "Privacy Policy" },
  wait: { it: "Un attimo…", en: "One moment…" },
  join: { it: "Entra nel team", en: "Join the team" },
});
