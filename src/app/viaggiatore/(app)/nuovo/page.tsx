import { getTravelerAllowance } from "@/lib/travelerAi";
import TravelerNewTrip from "./TravelerNewTrip";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(TRAVELER_TEXTS)).t("metaNew") };
}
export const maxDuration = 60;

export default async function TravelerNewTripPage() {
  const allowance = await getTravelerAllowance();
  return <TravelerNewTrip left={allowance.left} total={allowance.total} />;
}
