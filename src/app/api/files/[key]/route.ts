import { NextRequest, NextResponse } from "next/server";
import { readLocalUpload } from "@/lib/uploads";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  const result = await readLocalUpload(key);

  if (!result) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const isPdf = result.ext === "pdf";
  const headers: Record<string, string> = {
    "Content-Type": result.mimeType,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Disposition": isPdf
      ? 'inline; filename="credential.pdf"'
      : `inline; filename="asset.${result.ext}"`,
    "Content-Security-Policy": isPdf
      ? "sandbox; frame-ancestors 'self'"
      : "default-src 'none'; img-src 'self'; frame-ancestors 'self'",
  };

  return new NextResponse(new Uint8Array(result.data), {
    status: 200,
    headers,
  });
}
