import { cookies } from "next/headers";
import { PortfolioExperience } from "@/components/PortfolioExperience";
import { getPortfolioSnapshot } from "@/lib/repository";
import { VOTER_COOKIE_NAME } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const voterId = cookieStore.get(VOTER_COOKIE_NAME)?.value;
  const snapshot = await getPortfolioSnapshot(voterId);

  return <PortfolioExperience initialData={snapshot} />;
}
