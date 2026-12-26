import { NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isAdminRequest, jsonNoStore, verifySameOrigin } from "@/lib/security";
import {
  detectMagicFileType,
  MAX_UPLOAD_BYTES,
  storeValidatedUpload,
} from "@/lib/uploads";

const ALLOWED_FOLDERS = new Set(["projects", "certificates", "profile"]);
const ALLOWED_ACCEPTS = new Set(["image", "pdf", "any"]);

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore({ error: "Cross-origin request rejected." }, 403);
  }
  if (!isAdminRequest(request)) {
    return jsonNoStore({ error: "Admin authentication required." }, 401);
  }

  const rate = await checkRateLimit("upload", getClientIp(request));
  if (!rate.allowed) {
    return jsonNoStore(
      { error: `Upload rate limit reached. Try again in ${rate.retryAfterSeconds}s.` },
      429
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonNoStore({ error: "Expected multipart form data." }, 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonNoStore({ error: "No file provided." }, 422);
  }

  const folderRaw = String(formData.get("folder") || "projects");
  const acceptRaw = String(formData.get("accept") || "any");
  const folder = ALLOWED_FOLDERS.has(folderRaw)
    ? (folderRaw as "projects" | "certificates" | "profile")
    : "projects";
  const accept = ALLOWED_ACCEPTS.has(acceptRaw)
    ? (acceptRaw as "image" | "pdf" | "any")
    : "any";

  if (file.size === 0) {
    return jsonNoStore({ error: "Uploaded file is empty." }, 422);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonNoStore(
      { error: "File exceeds the 4 MB limit. Please compress or resize the file first." },
      413
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectMagicFileType(new Uint8Array(buffer));

  if (!detected) {
    return jsonNoStore(
      {
        error:
          "Unsupported file format. Only PNG, JPG, WebP, GIF images and PDF documents are accepted.",
      },
      422
    );
  }

  if (accept === "image" && detected.fileType !== "image") {
    return jsonNoStore(
      { error: "Please upload an image file (PNG, JPG, WebP, or GIF)." },
      422
    );
  }

  if (accept === "pdf" && detected.fileType !== "pdf") {
    return jsonNoStore({ error: "Please upload a PDF document." }, 422);
  }

  try {
    const stored = await storeValidatedUpload(buffer, detected, folder);
    return jsonNoStore(stored, 201);
  } catch (err) {
    console.error("[upload] storage failed:", err);
    return jsonNoStore({ error: "Failed to store uploaded file." }, 500);
  }
}
