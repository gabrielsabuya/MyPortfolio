import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "portfolio_studio_session";
export const VOTER_COOKIE_NAME = "portfolio_voter_id";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours
const DEV_FALLBACK_EMAIL = "gabrielsabuyabusiness@gmail.com";
const DEV_FALLBACK_PASSCODE = "studio-2026";
const DEV_FALLBACK_SECRET = "dev-only-editorial-portfolio-session-secret-do-not-use-in-prod";

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function isUsingDefaultDevPasscode(): boolean {
  return !isProduction() && !process.env.ADMIN_PASSCODE && !process.env.ADMIN_PASSCODE_HASH;
}

export function getConfiguredAdminEmail(): string | null {
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (configured) return configured;
  return isProduction() ? null : DEV_FALLBACK_EMAIL;
}

function getSessionSecret(): string | null {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (isProduction()) {
    return null;
  }
  return DEV_FALLBACK_SECRET;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a).digest();
  const digestB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Constant-time check for BOTH Admin Email and Admin Passcode (no short-circuiting).
 * Supports ADMIN_PASSCODE_HASH (`scrypt$<saltHex>$<hashHex>`) or ADMIN_PASSCODE.
 * In production, requires ADMIN_EMAIL and ADMIN_PASSCODE(_HASH) to be configured.
 */
export function verifyAdminCredentials(
  candidateEmail: string,
  candidatePasscode: string
): { ok: boolean; configError?: string } {
  const targetEmail = getConfiguredAdminEmail();
  if (!targetEmail) {
    return {
      ok: false,
      configError:
        "Admin account is not configured. Set ADMIN_EMAIL, ADMIN_PASSCODE, and SESSION_SECRET in Vercel Environment Variables.",
    };
  }

  const emailMatches = timingSafeStringEqual(
    candidateEmail.trim().toLowerCase(),
    targetEmail
  );

  const configuredHash = process.env.ADMIN_PASSCODE_HASH?.trim();
  if (configuredHash) {
    const parts = configuredHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      return { ok: false, configError: "Invalid ADMIN_PASSCODE_HASH format." };
    }
    const [, saltHex, expectedHex] = parts;
    const expectedBuf = Buffer.from(expectedHex, "hex");
    const derivedBuf = crypto.scryptSync(
      candidatePasscode,
      Buffer.from(saltHex, "hex"),
      expectedBuf.length
    );
    const passcodeMatches =
      derivedBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(derivedBuf, expectedBuf);
    return { ok: emailMatches && passcodeMatches };
  }

  const configuredPlain = process.env.ADMIN_PASSCODE?.trim();
  const targetPasscode =
    configuredPlain || (isProduction() ? null : DEV_FALLBACK_PASSCODE);

  if (!targetPasscode) {
    return {
      ok: false,
      configError:
        "Admin passcode is not configured yet. Set ADMIN_PASSCODE in Vercel Environment Variables and redeploy.",
    };
  }

  const salt = "editorial-portfolio-studio-passcode-v1";
  const candidateKey = crypto.scryptSync(candidatePasscode, salt, 32);
  const targetKey = crypto.scryptSync(targetPasscode, salt, 32);
  const passcodeMatches = crypto.timingSafeEqual(candidateKey, targetKey);

  return { ok: emailMatches && passcodeMatches };
}

function signToken(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createAdminSessionToken():
  | { token: string; maxAge: number }
  | { error: string } {
  const secret = getSessionSecret();
  if (!secret) {
    return {
      error: "SESSION_SECRET must be configured (at least 16 chars) in production.",
    };
  }
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  const nonce = crypto.randomBytes(16).toString("base64url");
  const payload = `v1.${expiresAt}.${nonce}`;
  const signature = signToken(payload, secret);
  return {
    token: `${payload}.${signature}`,
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const secret = getSessionSecret();
  if (!secret) return false;

  const segments = token.split(".");
  if (segments.length !== 4) return false;
  const [version, expiresStr, nonce, providedSig] = segments;
  if (version !== "v1" || !nonce || !providedSig) return false;

  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return false;
  }

  const payload = `${version}.${expiresStr}.${nonce}`;
  const expectedSig = signToken(payload, secret);

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function isAdminRequest(request: NextRequest): boolean {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function setAdminSessionCookie(
  response: NextResponse,
  token: string,
  maxAge: number
): void {
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function getOrCreateVoterId(
  request: NextRequest
): { voterId: string; isNew: boolean } {
  const existing = request.cookies.get(VOTER_COOKIE_NAME)?.value;
  if (existing && /^[a-f0-9-]{36}$/.test(existing)) {
    return { voterId: existing, isNew: false };
  }
  return { voterId: crypto.randomUUID(), isNew: true };
}

export function attachVoterCookie(response: NextResponse, voterId: string): void {
  response.cookies.set(VOTER_COOKIE_NAME, voterId, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/**
 * CSRF protection for cookie-authenticated and public state-changing requests.
 * Verifies Origin (or Referer fallback) matches the incoming Host header.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return originHost.toLowerCase() === host.toLowerCase();
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refererHost = new URL(referer).host;
      return refererHost.toLowerCase() === host.toLowerCase();
    } catch {
      return false;
    }
  }

  return !isProduction();
}

export function getClientIp(request: NextRequest): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0].trim();
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function jsonNoStore(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
