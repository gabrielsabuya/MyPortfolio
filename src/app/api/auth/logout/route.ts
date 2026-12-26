import { NextRequest } from "next/server";
import { clearAdminSessionCookie, jsonNoStore, verifySameOrigin } from "@/lib/security";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }

  const response = jsonNoStore({ authenticated: false });
  clearAdminSessionCookie(response);
  return response;
}
