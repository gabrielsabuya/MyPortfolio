import { NextRequest, NextResponse } from "next/server";
import { getProfile, updateProfile } from "@/lib/repository";
import { isAdminRequest, jsonNoStore, verifySameOrigin } from "@/lib/security";
import { profileInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const profile = await getProfile();
    return NextResponse.json({ profile });
  } catch (err) {
    console.error("[api/profile] GET failed:", err);
    return NextResponse.json({ error: "Failed to load profile." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }
  if (!isAdminRequest(request)) {
    return jsonNoStore({ error: "Admin authentication required." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON payload." }, 400);
  }

  const parsed = profileInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      {
        error: parsed.error.issues[0]?.message || "Invalid profile data.",
        issues: parsed.error.issues,
      },
      422
    );
  }

  try {
    const profile = await updateProfile({
      ...parsed.data,
      avatarUrl: parsed.data.avatarUrl ?? null,
      resumeUrl: parsed.data.resumeUrl ?? null,
    });
    return jsonNoStore({ profile });
  } catch (err) {
    console.error("[api/profile] PUT failed:", err);
    return jsonNoStore({ error: "Failed to save profile." }, 500);
  }
}
