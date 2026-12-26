import { NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getStorageStatus } from "@/lib/repository";
import {
  createAdminSessionToken,
  getClientIp,
  getConfiguredAdminEmail,
  jsonNoStore,
  setAdminSessionCookie,
  verifyAdminCredentials,
  verifySameOrigin,
} from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }

  const clientIp = getClientIp(request);
  const rate = await checkRateLimit("auth", clientIp);
  if (!rate.allowed) {
    return jsonNoStore(
      {
        error: `Too many login attempts. Please wait ${rate.retryAfterSeconds}s and try again.`,
      },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid request payload." }, 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: parsed.error.issues[0]?.message || "Email and passcode are required." },
      422
    );
  }

  const verified = verifyAdminCredentials(parsed.data.email, parsed.data.passcode);
  if (verified.configError) {
    return jsonNoStore({ error: verified.configError }, 503);
  }
  if (!verified.ok) {
    return jsonNoStore({ error: "Invalid admin email or passcode." }, 401);
  }

  const session = createAdminSessionToken();
  if ("error" in session) {
    return jsonNoStore({ error: session.error }, 503);
  }

  const response = jsonNoStore({
    authenticated: true,
    adminEmail: getConfiguredAdminEmail(),
    storage: getStorageStatus(),
  });
  setAdminSessionCookie(response, session.token, session.maxAge);
  return response;
}
