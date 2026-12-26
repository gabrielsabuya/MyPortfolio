import { z } from "zod";
import {
  CERTIFICATE_KINDS,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  WISH_CATEGORIES,
  WISH_PLATFORMS,
  WISH_STATUSES,
  WISH_URGENCIES,
} from "@/types/portfolio";

/**
 * Validates URLs strictly to prevent javascript: / data: XSS injection.
 * Allows safe relative asset paths (/api/files/..., /demo/...) or http(s) URLs.
 */
export function isSafeHttpUrl(val: string): boolean {
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(val: string): boolean {
  if (val.startsWith("/api/files/") || val.startsWith("/demo/")) {
    return !val.includes("..") && !val.includes("\\");
  }
  return isSafeHttpUrl(val);
}

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .refine((v) => !v || isSafeHttpUrl(v), {
    message: "URL must start with https:// or http://",
  });

const optionalMediaUrl = z
  .string()
  .trim()
  .max(600)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .refine((v) => !v || isSafeMediaUrl(v), {
    message: "Media URL must be an uploaded file path or http(s) URL",
  });

const stringListSchema = z
  .array(z.string().trim().min(1).max(120))
  .max(16)
  .default([]);

export const projectInputSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(120),
  tagline: z.string().trim().min(4, "Tagline must be at least 4 characters").max(200),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(4000),
  category: z.enum(PROJECT_CATEGORIES),
  year: z.string().trim().regex(/^\d{4}$/, "Year must be a 4-digit year (e.g. 2026)"),
  status: z.enum(PROJECT_STATUSES).default("Live"),
  featured: z.boolean().default(false),
  coverUrl: optionalMediaUrl,
  galleryUrls: z
    .array(z.string().trim().max(600).refine(isSafeMediaUrl, "Invalid media URL"))
    .max(8)
    .default([]),
  techStack: stringListSchema,
  highlights: z.array(z.string().trim().min(1).max(240)).max(10).default([]),
  liveUrl: optionalHttpUrl,
  repoUrl: optionalHttpUrl,
  fulfilledWishId: z
    .string()
    .trim()
    .max(80)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  sortOrder: z.number().int().min(0).max(9999).default(100),
});

export const certificateInputSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(140),
  issuer: z.string().trim().min(2, "Issuer must be at least 2 characters").max(120),
  kind: z.enum(CERTIFICATE_KINDS).default("Certificate"),
  issueDate: z.string().trim().min(3, "Issue date is required").max(40),
  expiryDate: z
    .string()
    .trim()
    .max(40)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  credentialId: z
    .string()
    .trim()
    .max(120)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  credentialUrl: optionalHttpUrl,
  fileUrl: optionalMediaUrl,
  fileType: z.enum(["image", "pdf"]).nullable().optional(),
  skills: stringListSchema,
  description: z.string().trim().max(1500).default(""),
  featured: z.boolean().default(false),
});

export const createWishSchema = z.object({
  title: z.string().trim().min(4, "Give your system idea a clear title").max(120),
  platform: z.enum(WISH_PLATFORMS),
  category: z.enum(WISH_CATEGORIES),
  problemStatement: z
    .string()
    .trim()
    .min(15, "Describe the problem and dream outcome (at least 15 characters)")
    .max(2500),
  keyFeatures: z
    .array(z.string().trim().min(2).max(140))
    .min(1, "Add at least one core feature")
    .max(6, "Maximum 6 core features"),
  targetAudience: z.string().trim().min(2, "Who is this system for?").max(160),
  urgency: z.enum(WISH_URGENCIES).default("Really Need This"),
  visibility: z.enum(["public", "private"]).default("public"),
  submitterName: z
    .string()
    .trim()
    .max(80)
    .transform((v) => (v === "" ? "Anonymous Dreamer" : v))
    .default("Anonymous Dreamer"),
  contactEmail: z
    .string()
    .trim()
    .max(160)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .refine((v) => !v || z.string().email().safeParse(v).success, {
      message: "Please enter a valid email address",
    }),
});

export const adminUpdateWishSchema = z.object({
  status: z.enum(WISH_STATUSES).optional(),
  visibility: z.enum(["public", "private"]).optional(),
  ownerNote: z
    .string()
    .trim()
    .max(1200)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  builtProjectId: z
    .string()
    .trim()
    .max(80)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  builtUrl: optionalHttpUrl,
});

const skillGroupSchema = z.object({
  id: z.string().trim().min(1).max(60),
  category: z.string().trim().min(1).max(80),
  items: z.array(z.string().trim().min(1).max(60)).max(24),
});

const experienceItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  role: z.string().trim().min(2).max(120),
  organization: z.string().trim().min(2).max(120),
  period: z.string().trim().min(2).max(60),
  summary: z.string().trim().max(500),
  type: z.enum(["work", "education", "milestone"]),
});

export const profileInputSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  monogram: z.string().trim().min(1).max(4),
  role: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(6).max(200),
  bio: z.string().trim().min(10).max(1600),
  location: z.string().trim().max(100),
  availability: z.string().trim().max(120),
  avatarUrl: optionalMediaUrl,
  resumeUrl: optionalMediaUrl,
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Invalid email"),
  githubUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || isSafeHttpUrl(v), "Invalid GitHub URL"),
  linkedinUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || isSafeHttpUrl(v), "Invalid LinkedIn URL"),
  xUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || isSafeHttpUrl(v), "Invalid X/Twitter URL"),
  websiteUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || isSafeHttpUrl(v), "Invalid Website URL"),
  skills: z.array(skillGroupSchema).max(12),
  experiences: z.array(experienceItemSchema).max(20),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email address").max(160),
  passcode: z.string().min(1, "Passcode is required").max(128),
});

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "project"
  );
}
