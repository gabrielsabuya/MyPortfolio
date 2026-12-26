import { NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { createWish, listAllWishesAdmin, listPublicWishes } from "@/lib/repository";
import {
  attachVoterCookie,
  getClientIp,
  getOrCreateVoterId,
  isAdminRequest,
  jsonNoStore,
  verifySameOrigin,
  VOTER_COOKIE_NAME,
} from "@/lib/security";
import { createWishSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const scope = request.nextUrl.searchParams.get("scope");

  if (scope === "admin") {
    if (!isAdminRequest(request)) {
      return jsonNoStore({ error: "Admin authentication required." }, 401);
    }
    try {
      const wishes = await listAllWishesAdmin();
      return jsonNoStore({ wishes });
    } catch (err) {
      console.error("[api/wishes] admin GET failed:", err);
      return jsonNoStore({ error: "Failed to load wishes." }, 500);
    }
  }

  try {
    const voterId = request.cookies.get(VOTER_COOKIE_NAME)?.value;
    const wishes = await listPublicWishes(voterId);
    return jsonNoStore({ wishes });
  } catch (err) {
    console.error("[api/wishes] GET failed:", err);
    return jsonNoStore({ error: "Failed to load community wishboard." }, 500);
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }

  const rate = await checkRateLimit("wishCreate", getClientIp(request));
  if (!rate.allowed) {
    return jsonNoStore(
      {
        error: `You have submitted several wishes recently. Please try again in ${rate.retryAfterSeconds}s.`,
      },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON payload." }, 400);
  }

  const parsed = createWishSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      {
        error: parsed.error.issues[0]?.message || "Please check your wish details.",
        issues: parsed.error.issues,
      },
      422
    );
  }

  const { voterId, isNew } = getOrCreateVoterId(request);

  try {
    const created = await createWish(
      {
        ...parsed.data,
        contactEmail: parsed.data.contactEmail ?? null,
      },
      voterId
    );

    const response = jsonNoStore(
      {
        ticketCode: created.ticketCode,
        visibility: created.visibility,
        wish: created.visibility === "public" ? created.wish : null,
      },
      201
    );

    if (isNew) {
      attachVoterCookie(response, voterId);
    }
    return response;
  } catch (err) {
    console.error("[api/wishes] POST failed:", err);
    return jsonNoStore({ error: "Could not submit your wish right now." }, 500);
  }
}
