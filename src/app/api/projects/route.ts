import { NextRequest, NextResponse } from "next/server";
import { createProject, listProjects } from "@/lib/repository";
import { isAdminRequest, jsonNoStore, verifySameOrigin } from "@/lib/security";
import { projectInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projects = await listProjects();
    return NextResponse.json({ projects });
  } catch (err) {
    console.error("[api/projects] GET failed:", err);
    return NextResponse.json({ error: "Failed to load projects." }, { status: 500 });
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
    const project = await createProject({
      ...parsed.data,
      coverUrl: parsed.data.coverUrl ?? null,
      liveUrl: parsed.data.liveUrl ?? null,
      repoUrl: parsed.data.repoUrl ?? null,
      fulfilledWishId: parsed.data.fulfilledWishId ?? null,
    });
    return jsonNoStore({ project }, 201);
  } catch (err) {
    console.error("[api/projects] POST failed:", err);
    return jsonNoStore({ error: "Failed to create project." }, 500);
  }
}
