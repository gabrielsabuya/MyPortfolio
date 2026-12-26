import { NextRequest } from "next/server";
import { deleteWish, updateWishAdmin } from "@/lib/repository";
import { isAdminRequest, jsonNoStore, verifySameOrigin } from "@/lib/security";
import { adminUpdateWishSchema } from "@/lib/validation";

export async function PATCH(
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

  const parsed = adminUpdateWishSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      {
        error: parsed.error.issues[0]?.message || "Invalid wish update.",
        issues: parsed.error.issues,
      },
      422
    );
  }

  try {
    const updated = await updateWishAdmin(id, parsed.data);
    if (!updated) {
      return jsonNoStore({ error: "Wish not found." }, 404);
    }
    return jsonNoStore({ wish: updated });
  } catch (err) {
    console.error("[api/wishes/[id]] PATCH failed:", err);
    return jsonNoStore({ error: "Failed to update wish." }, 500);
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
    const deleted = await deleteWish(id);
    if (!deleted) {
      return jsonNoStore({ error: "Wish not found." }, 404);
    }
    return jsonNoStore({ deleted: true, id });
  } catch (err) {
    console.error("[api/wishes/[id]] DELETE failed:", err);
    return jsonNoStore({ error: "Failed to delete wish." }, 500);
  }
}
