import { NextRequest, NextResponse } from "next/server";
import { getPortfolioSnapshot } from "@/lib/repository";
import { VOTER_COOKIE_NAME } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const voterId = request.cookies.get(VOTER_COOKIE_NAME)?.value;
    const snapshot = await getPortfolioSnapshot(voterId);
    return NextResponse.json(snapshot, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[api/portfolio] failed:", err);
    return NextResponse.json({ error: "Failed to load portfolio." }, { status: 500 });
  }
}
