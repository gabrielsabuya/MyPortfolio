export const PROJECT_CATEGORIES = [
  "Web App",
  "Mobile App",
  "Full-Stack System",
  "AI & Automation",
  "UI / Design System",
  "Open Source",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_STATUSES = [
  "Live",
  "In Development",
  "Case Study",
  "Archived",
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const CERTIFICATE_KINDS = [
  "Certificate",
  "Award",
  "Education",
  "License",
  "Badge",
] as const;

export type CertificateKind = (typeof CERTIFICATE_KINDS)[number];

export const WISH_PLATFORMS = [
  "Web Application",
  "Mobile App (iOS & Android)",
  "Web + Mobile Suite",
  "AI / Automation Tool",
  "Browser Extension / CLI",
] as const;

export type WishPlatform = (typeof WISH_PLATFORMS)[number];

export const WISH_CATEGORIES = [
  "Productivity",
  "Finance",
  "Health & Wellness",
  "Education",
  "Community & Social",
  "Business Operations",
  "Creator Tools",
  "Other",
] as const;

export type WishCategory = (typeof WISH_CATEGORIES)[number];

export const WISH_URGENCIES = [
  "Nice to Have",
  "Really Need This",
  "Urgent Problem",
] as const;

export type WishUrgency = (typeof WISH_URGENCIES)[number];

export const WISH_STATUSES = [
  "Submitted",
  "Reviewing",
  "In Progress",
  "Built",
  "Archived",
] as const;

export type WishStatus = (typeof WISH_STATUSES)[number];

export type WishVisibility = "public" | "private";

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  period: string;
  summary: string;
  type: "work" | "education" | "milestone";
}

export interface Profile {
  displayName: string;
  monogram: string;
  role: string;
  headline: string;
  bio: string;
  location: string;
  availability: string;
  avatarUrl: string | null;
  resumeUrl: string | null;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  xUrl: string;
  websiteUrl: string;
  skills: SkillGroup[];
  experiences: ExperienceItem[];
  updatedAt: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: ProjectCategory;
  year: string;
  status: ProjectStatus;
  featured: boolean;
  coverUrl: string | null;
  galleryUrls: string[];
  techStack: string[];
  highlights: string[];
  liveUrl: string | null;
  repoUrl: string | null;
  fulfilledWishId: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  kind: CertificateKind;
  issueDate: string;
  expiryDate: string | null;
  credentialId: string | null;
  credentialUrl: string | null;
  fileUrl: string | null;
  fileType: "image" | "pdf" | null;
  skills: string[];
  description: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SystemWish {
  id: string;
  ticketCode: string;
  title: string;
  platform: WishPlatform;
  category: WishCategory;
  problemStatement: string;
  keyFeatures: string[];
  targetAudience: string;
  urgency: WishUrgency;
  visibility: WishVisibility;
  submitterName: string;
  contactEmail: string | null;
  status: WishStatus;
  upvotes: number;
  ownerNote: string | null;
  builtProjectId: string | null;
  builtUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PublicSystemWish = Omit<SystemWish, "contactEmail"> & {
  hasUpvoted: boolean;
};

export interface StorageStatus {
  databaseMode: "neon-postgres" | "local-json";
  blobMode: "vercel-blob" | "local-files";
  rateLimitMode: "upstash-redis" | "local-memory";
  usingDefaultDevPasscode: boolean;
}

export interface PortfolioSnapshot {
  profile: Profile;
  projects: Project[];
  certificates: Certificate[];
  wishes: PublicSystemWish[];
  stats: {
    projectCount: number;
    certificateCount: number;
    publicWishCount: number;
    builtWishCount: number;
  };
}
