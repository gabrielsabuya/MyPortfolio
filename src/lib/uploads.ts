import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { del, put } from "@vercel/blob";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (fits safely inside Vercel 4.5 MB request body limit)

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");
const SAFE_LOCAL_KEY_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp|gif|pdf)$/;

export interface DetectedFileType {
  ext: "png" | "jpg" | "webp" | "gif" | "pdf";
  mimeType: string;
  fileType: "image" | "pdf";
}

export function isVercelBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

/**
 * Inspects file magic bytes directly. Never trusts user-provided extension or Content-Type.
 * SVG and HTML are intentionally excluded to prevent stored XSS.
 */
export function detectMagicFileType(bytes: Uint8Array): DetectedFileType | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", mimeType: "image/png", fileType: "image" };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mimeType: "image/jpeg", fileType: "image" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", mimeType: "image/webp", fileType: "image" };
  }

  // GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { ext: "gif", mimeType: "image/gif", fileType: "image" };
  }

  // PDF: %PDF-
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { ext: "pdf", mimeType: "application/pdf", fileType: "pdf" };
  }

  return null;
}

export interface StoredUploadResult {
  url: string;
  fileType: "image" | "pdf";
  mimeType: string;
  size: number;
  storage: "vercel-blob" | "local-files";
}

export async function storeValidatedUpload(
  buffer: Buffer,
  detected: DetectedFileType,
  folder: "projects" | "certificates" | "profile"
): Promise<StoredUploadResult> {
  const safeKey = `${crypto.randomUUID()}.${detected.ext}`;

  if (isVercelBlobConfigured()) {
    const blob = await put(`portfolio/${folder}/${safeKey}`, buffer, {
      access: "public",
      contentType: detected.mimeType,
      addRandomSuffix: false,
    });
    return {
      url: blob.url,
      fileType: detected.fileType,
      mimeType: detected.mimeType,
      size: buffer.length,
      storage: "vercel-blob",
    };
  }

  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const targetPath = path.resolve(LOCAL_UPLOAD_DIR, safeKey);
  const rootPath = path.resolve(LOCAL_UPLOAD_DIR);

  if (!targetPath.startsWith(rootPath + path.sep)) {
    throw new Error("Refused upload path outside allowlisted root.");
  }

  await fs.writeFile(targetPath, buffer);
  return {
    url: `/api/files/${safeKey}`,
    fileType: detected.fileType,
    mimeType: detected.mimeType,
    size: buffer.length,
    storage: "local-files",
  };
}

export async function readLocalUpload(
  key: string
): Promise<{ data: Buffer; mimeType: string; ext: string } | null> {
  if (!SAFE_LOCAL_KEY_RE.test(key)) {
    return null;
  }

  const rootReal = await fs.realpath(LOCAL_UPLOAD_DIR).catch(() => null);
  if (!rootReal) return null;

  const candidatePath = path.join(rootReal, key);
  const targetReal = await fs.realpath(candidatePath).catch(() => null);
  if (!targetReal || !targetReal.startsWith(rootReal + path.sep)) {
    return null;
  }

  const data = await fs.readFile(targetReal).catch(() => null);
  if (!data) return null;

  const ext = path.extname(key).slice(1).toLowerCase();
  const mimeMap: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    pdf: "application/pdf",
  };

  return {
    data,
    mimeType: mimeMap[ext] || "application/octet-stream",
    ext,
  };
}

export async function deleteStoredAssetIfOwned(url: string | null | undefined): Promise<void> {
  if (!url) return;

  if (url.startsWith("/api/files/")) {
    const key = url.slice("/api/files/".length);
    if (!SAFE_LOCAL_KEY_RE.test(key)) return;
    const rootReal = await fs.realpath(LOCAL_UPLOAD_DIR).catch(() => null);
    if (!rootReal) return;
    const targetReal = await fs.realpath(path.join(rootReal, key)).catch(() => null);
    if (!targetReal || !targetReal.startsWith(rootReal + path.sep)) return;
    await fs.unlink(targetReal).catch(() => undefined);
    return;
  }

  if (isVercelBlobConfigured() && url.includes(".blob.vercel-storage.com/portfolio/")) {
    await del(url).catch(() => undefined);
  }
}
