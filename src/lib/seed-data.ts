import type { Certificate, Profile, Project, SystemWish } from "@/types/portfolio";

export interface LocalStoreShape {
  profile: Profile;
  projects: Project[];
  certificates: Certificate[];
  wishes: SystemWish[];
  wishVotes: Record<string, string[]>; // wishId -> voterIds[]
  nextWishSeq: number;
}

/**
 * Clean baseline for fresh databases — zero fake projects, certificates,
 * wishes, or placeholder experience entries. Everything is added dynamically
 * via Admin Studio or the visitor System Wishboard.
 */
export function createSeedData(): LocalStoreShape {
  const now = new Date().toISOString();

  const profile: Profile = {
    displayName: "Gabriel Sabuya",
    monogram: "GS",
    role: "Full-Stack Web & Mobile Developer",
    headline:
      "Designing and shipping calm, resilient web & mobile systems — from raw idea to production.",
    bio: "I build practical digital products across web and mobile with an emphasis on craft, security, and speed. Explore my projects and verified credentials below, or pitch a web or mobile app you want to make happen on the System Wishboard.",
    location: "Ormoc City, Philippines",
    availability: "Open for builds & collaborations",
    avatarUrl: null,
    resumeUrl: null,
    email: "gabrielsabuyabusiness@gmail.com",
    githubUrl: "https://github.com/gabrielsabuya",
    linkedinUrl: "",
    xUrl: "",
    websiteUrl: "",
    skills: [
      {
        id: "sk-web",
        category: "Web Engineering",
        items: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
      },
      {
        id: "sk-mobile",
        category: "Mobile Development",
        items: ["Flutter", "Firebase", "Google Maps"],
      },
      {
        id: "sk-backend",
        category: "Backend & Cloud",
        items: ["Node.js", "PostgreSQL", "Cloud Firestore", "Vercel"],
      },
    ],
    experiences: [],
    updatedAt: now,
  };

  return {
    profile,
    projects: [],
    certificates: [],
    wishes: [],
    wishVotes: {},
    nextWishSeq: 1,
  };
}
