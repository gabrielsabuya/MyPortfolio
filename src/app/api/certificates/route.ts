import { NextRequest, NextResponse } from "next/server";
import { createCertificate, listCertificates } from "@/lib/repository";
import { isAdminRequest, jsonNoStore, verifySameOrigin } from "@/lib/security";
import { certificateInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const certificates = await listCertificates();
    return NextResponse.json({ certificates });
  } catch (err) {
    console.error("[api/certificates] GET failed:", err);
    return NextResponse.json({ error: "Failed to load certificates." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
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

  const parsed = certificateInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      {
        error: parsed.error.issues[0]?.message || "Invalid certificate fields.",
        issues: parsed.error.issues,
      },
      422
    );
  }

  try {
    const certificate = await createCertificate({
      ...parsed.data,
      expiryDate: parsed.data.expiryDate ?? null,
      credentialId: parsed.data.credentialId ?? null,
      credentialUrl: parsed.data.credentialUrl ?? null,
      fileUrl: parsed.data.fileUrl ?? null,
      fileType: parsed.data.fileType ?? null,
    });
    return jsonNoStore({ certificate }, 201);
  } catch (err) {
    console.error("[api/certificates] POST failed:", err);
    return jsonNoStore({ error: "Failed to create certificate." }, 500);
  }
}
