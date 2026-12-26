import { NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { toggleWishUpvote } from "@/lib/repository";
import {
  attachVoterCookie,
  getClientIp,
  getOrCreateVoterId,
  jsonNoStore,
  verifySameOrigin,
} from "@/lib/security";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }

  const rate = await checkRateLimit("wishUpvote", getClientIp(request));
  if (!rate.allowed) {
    return jsonNoStore(
      { error: `Slow down a bit — try again in ${rate.retryAfterSeconds}s.` },
      429
    );
  }

  const { id } = await context.params;
  const { voterId, isNew } = getOrCreateVoterId(request);

  try {
    const result = await toggleWishUpvote(id, voterId);
    if (!result) {
      return jsonNoStore({ error: "Public wish not found." }, 404);
    }

    const response = jsonNoStore(result);
    if (isNew) {
      attachVoterCookie(response, voterId);
    }
    return response;
  } catch (err) {
    console.error("[api/wishes/[id]/upvote] POST failed:", err);
    return jsonNoStore({ error: "Failed to toggle upvote." }, 500);
  }
}
