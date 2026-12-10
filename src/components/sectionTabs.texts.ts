import { defineTexts } from "@/lib/i18n/texts";

// Nomi delle schede delle voci di menu che ne raggruppano più di una
export const TABS_TEXTS = defineTexts({
  teamLabel: { it: "Team e reparti", en: "Team and departments" },
  team: { it: "Team", en: "Team" },
  departments: { it: "Reparti e smistamento", en: "Departments & routing" },
  log: { it: "Registro delle modifiche", en: "Change log" },
  discountLabel: { it: "Sconto Rotta e inviti", en: "Route Discount and invitations" },
  discount: { it: "Sconto Rotta", en: "Route Discount" },
  invite: { it: "Invita un collega", en: "Invite a colleague" },
});
