import { NextRequest } from "next/server";
import { deleteProject, updateProject } from "@/lib/repository";
import { isAdminRequest, jsonNoStore, verifySameOrigin } from "@/lib/security";
import { deleteStoredAssetIfOwned } from "@/lib/uploads";
import { projectInputSchema } from "@/lib/validation";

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

  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      {
        error: parsed.error.issues[0]?.message || "Invalid project fields.",
        issues: parsed.error.issues,
      },
      422
    );
  }

  try {
    const updated = await updateProject(id, {
      ...parsed.data,
      coverUrl: parsed.data.coverUrl ?? null,
      liveUrl: parsed.data.liveUrl ?? null,
      repoUrl: parsed.data.repoUrl ?? null,
      fulfilledWishId: parsed.data.fulfilledWishId ?? null,
    });

    if (!updated) {
      return jsonNoStore({ error: "Project not found." }, 404);
    }
    return jsonNoStore({ project: updated });
  } catch (err) {
    console.error("[api/projects/[id]] PUT failed:", err);
    return jsonNoStore({ error: "Failed to update project." }, 500);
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
    const removed = await deleteProject(id);
    if (!removed) {
      return jsonNoStore({ error: "Project not found." }, 404);
    }

    // Best-effort cleanup of owned uploaded assets
    const urls = new Set<string>();
    if (removed.coverUrl) urls.add(removed.coverUrl);
    for (const u of removed.galleryUrls) urls.add(u);
    await Promise.all(Array.from(urls).map((u) => deleteStoredAssetIfOwned(u)));

    return jsonNoStore({ deleted: true, id });
  } catch (err) {
    console.error("[api/projects/[id]] DELETE failed:", err);
    return jsonNoStore({ error: "Failed to delete project." }, 500);
  }
}
