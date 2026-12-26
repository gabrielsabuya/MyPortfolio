import { NextRequest } from "next/server";
import { deleteCertificate, updateCertificate } from "@/lib/repository";
import { isAdminRequest, jsonNoStore, verifySameOrigin } from "@/lib/security";
import { deleteStoredAssetIfOwned } from "@/lib/uploads";
import { certificateInputSchema } from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }
  if (!isAdminRequest(request)) {
    return jsonNoStore({ error: "Admin authentication required." }, 401);
  }

  const { id } = await context.params;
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
    const updated = await updateCertificate(id, {
      ...parsed.data,
      expiryDate: parsed.data.expiryDate ?? null,
      credentialId: parsed.data.credentialId ?? null,
      credentialUrl: parsed.data.credentialUrl ?? null,
      fileUrl: parsed.data.fileUrl ?? null,
      fileType: parsed.data.fileType ?? null,
    });

    if (!updated) {
      return jsonNoStore({ error: "Certificate not found." }, 404);
    }
    return jsonNoStore({ certificate: updated });
  } catch (err) {
    console.error("[api/certificates/[id]] PUT failed:", err);
    return jsonNoStore({ error: "Failed to update certificate." }, 500);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }
  if (!isAdminRequest(request)) {
    return jsonNoStore({ error: "Admin authentication required." }, 401);
  }

  const { id } = await context.params;

  try {
    const removed = await deleteCertificate(id);
    if (!removed) {
      return jsonNoStore({ error: "Certificate not found." }, 404);
    }

    await deleteStoredAssetIfOwned(removed.fileUrl);
    return jsonNoStore({ deleted: true, id });
  } catch (err) {
    console.error("[api/certificates/[id]] DELETE failed:", err);
    return jsonNoStore({ error: "Failed to delete certificate." }, 500);
  }
}
