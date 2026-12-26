import type { Certificate, Profile, Project, SystemWish } from "@/types/portfolio";

export interface LocalStoreShape {
  profile: Profile;
  projects: Project[];
  certificates: Certificate[];
  wishes: SystemWish[];
  wishVotes: Record<string, string[]>; // wishId -> voterIds[]
  nextWishSeq: number;
}

export function createSeedData(): LocalStoreShape {
  const now = "2026-10-15T09:00:00.000Z";

  const profile: Profile = {
    displayName: "Gabriel Sabuya",
    monogram: "GS",
    role: "Full-Stack Product & Systems Engineer",
    headline:
      "Designing and shipping calm, resilient web & mobile systems — from raw idea to production.",
    bio: "I build practical digital products across web and mobile with an editorial attention to craft, security, and speed. Explore my curated archive of projects and credentials below, or drop a system wish on the community Wishboard if there is an app you want me to bring to life.",
    location: "Philippines · Remote Worldwide",
    availability: "Open for builds & collaborations",
    avatarUrl: null,
    resumeUrl: null,
    email: "gabrielsabuyabusiness@gmail.com",
    githubUrl: "https://github.com/gabrielsabuya",
    linkedinUrl: "https://linkedin.com",
    xUrl: "",
    websiteUrl: "",
    skills: [
      {
        id: "sk-web",
        category: "Web & Frontend Architecture",
        items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Design Systems", "Accessibility"],
      },
      {
        id: "sk-mobile",
        category: "Mobile & Cross-Platform",
        items: ["React Native", "Expo", "Flutter", "Offline-First Sync", "Push Notifications"],
      },
      {
        id: "sk-backend",
        category: "Backend, Data & Cloud",
        items: ["Node.js", "PostgreSQL", "Vercel", "REST & GraphQL", "Redis", "Security Engineering"],
      },
    ],
    experiences: [
      {
        id: "exp-1",
        role: "Lead Full-Stack Engineer",
        organization: "Independent Product Studio",
        period: "2024 — Present",
        summary:
          "Partnering with founders and teams to architect web platforms, mobile apps, and internal operations tools from zero to launch.",
        type: "work",
      },
      {
        id: "exp-2",
        role: "Software Engineer",
        organization: "Digital Systems Lab",
        period: "2022 — 2024",
        summary:
          "Built multi-tenant web applications, real-time dashboards, and mobile companions serving 40k+ monthly users.",
        type: "work",
      },
      {
        id: "exp-3",
        role: "B.S. in Computer Science",
        organization: "University of Technology",
        period: "2018 — 2022",
        summary:
          "Focused on software engineering, distributed databases, and human-computer interaction.",
        type: "education",
      },
    ],
    updatedAt: now,
  };

  const projects: Project[] = [
    {
      id: "proj-feasta",
      slug: "feasta-catering-platform",
      title: "Feasta",
      tagline:
        "Web & mobile multi-sided platform for catering booking, event customization, and scheduling in Ormoc City.",
      description:
        "Feasta is a multi-sided web and mobile platform built for catering service discovery, customizable event package booking, and end-to-end scheduling in Ormoc City.\n\nEngineered as a unified pnpm monorepo, Feasta connects customers, verified catering providers, and platform administrators across a Next.js web portal and a Flutter mobile app backed by Firebase Cloud Functions, Cloud Firestore, Firebase Auth, App Check, and Google Maps.",
      category: "Full-Stack System",
      year: "2026",
      status: "Live",
      featured: true,
      coverUrl: "/demo/project-feasta.svg",
      galleryUrls: ["/demo/project-feasta.svg"],
      techStack: [
        "Next.js",
        "Flutter",
        "TypeScript",
        "Firebase",
        "Cloud Firestore",
        "Cloud Functions",
        "Google Maps",
        "Tailwind CSS",
        "Radix UI",
      ],
      highlights: [
        "Multi-sided architecture serving Customers, Verified Catering Providers, and Platform Admins across Web (Next.js) and Mobile (Flutter).",
        "Customizable catering package builder with menu items, add-ons, real-time booking timelines, initial payment expiration policies, and in-app chat.",
        "Provider onboarding verification, availability scheduling, setup gallery management, and location search powered by Google Maps & Cloud Functions.",
        "Security-hardened with Firestore/Storage Security Rules, Firebase App Check, Flutter Secure Storage, and automated emulator, accessibility, and security test suites.",
      ],
      liveUrl: "https://feasta-web.vercel.app",
      repoUrl: "https://github.com/Gabbbiiiiiiiii/Feasta",
      fulfilledWishId: null,
      sortOrder: 0,
      createdAt: "2026-06-19T07:02:57.000Z",
      updatedAt: "2026-12-24T11:32:54.000Z",
    },
    {
      id: "proj-ledger-atlas",
      slug: "atlas-field-ops",
      title: "Atlas Field Ops",
      tagline: "Offline-first mobile inspection & dispatch suite for distributed service teams.",
      description:
        "Built for field technicians working in low-connectivity environments. Atlas pairs a local-first mobile client with an editorial web command desk so teams capture photo audits, sync automatically on reconnection, and generate signed PDF reports in seconds.",
      category: "Mobile App",
      year: "2026",
      status: "Live",
      featured: true,
      coverUrl: "/demo/project-atlas.svg",
      galleryUrls: ["/demo/project-atlas.svg"],
      techStack: ["React Native", "Next.js", "PostgreSQL", "Sync Engine", "Vercel Blob"],
      highlights: [
        "Zero data loss across 72-hour offline field sessions using deterministic conflict resolution.",
        "Cut weekly inspection report compilation from 4 hours down to under 90 seconds.",
        "Role-scoped audit logs and encrypted media uploads.",
      ],
      liveUrl: "https://example.com/atlas",
      repoUrl: "https://github.com",
      fulfilledWishId: "wish-001",
      sortOrder: 1,
      createdAt: "2026-08-10T10:00:00.000Z",
      updatedAt: "2026-09-12T10:00:00.000Z",
    },
    {
      id: "proj-pulse-ledger",
      slug: "kinetix-budget-folio",
      title: "Folio Cashflow Studio",
      tagline: "Calm personal & freelance cashflow planner with invoice forecasting.",
      description:
        "A tactile web financial workspace built for independent creatives and engineers. Combines multi-currency invoice tracking, tax set-aside buckets, and 90-day runway projections without spreadsheet overwhelm.",
      category: "Web App",
      year: "2026",
      status: "Live",
      featured: true,
      coverUrl: "/demo/project-folio.svg",
      galleryUrls: ["/demo/project-folio.svg"],
      techStack: ["Next.js", "TypeScript", "Neon Postgres", "Tailwind CSS", "Zod"],
      highlights: [
        "Interactive runway simulator with instant scenario toggles.",
        "Automated quarterly tax reserve calculations per client contract.",
        "CSV & clean printable ledger exports.",
      ],
      liveUrl: "https://example.com/folio",
      repoUrl: "https://github.com",
      fulfilledWishId: null,
      sortOrder: 2,
      createdAt: "2026-05-04T10:00:00.000Z",
      updatedAt: "2026-06-20T10:00:00.000Z",
    },
    {
      id: "proj-study-loom",
      slug: "loom-study-planner",
      title: "Loom Research Vault",
      tagline: "Citation-first reading library and spaced repetition companion.",
      description:
        "Helps students and researchers turn scattered PDF highlights, lecture notes, and web clippings into structured concept maps and bite-sized review queues.",
      category: "Full-Stack System",
      year: "2025",
      status: "Case Study",
      featured: false,
      coverUrl: "/demo/project-loom.svg",
      galleryUrls: ["/demo/project-loom.svg"],
      techStack: ["Next.js", "PostgreSQL", "PDF.js", "Upstash Redis", "TypeScript"],
      highlights: [
        "Sub-50ms full-text search across thousands of structured notes.",
        "Adaptive spaced-repetition scheduling tuned for exam preparation.",
        "Keyboard-first editorial reading mode.",
      ],
      liveUrl: null,
      repoUrl: "https://github.com",
      fulfilledWishId: null,
      sortOrder: 3,
      createdAt: "2025-11-18T10:00:00.000Z",
      updatedAt: "2025-12-01T10:00:00.000Z",
    },
  ];

  const certificates: Certificate[] = [
    {
      id: "cert-cloud-arch",
      title: "Cloud Solutions Architect Associate",
      issuer: "Amazon Web Services",
      kind: "Certificate",
      issueDate: "2026-03",
      expiryDate: "2029-03",
      credentialId: "AWS-SAA-2026-8841",
      credentialUrl: "https://aws.amazon.com/verification",
      fileUrl: "/demo/cert-cloud.svg",
      fileType: "image",
      skills: ["Cloud Architecture", "IAM Security", "Serverless", "Networking"],
      description:
        "Validated expertise in designing resilient, cost-optimized, and secure distributed systems in the cloud.",
      featured: true,
      createdAt: "2026-03-20T10:00:00.000Z",
      updatedAt: "2026-03-20T10:00:00.000Z",
    },
    {
      id: "cert-fullstack-sec",
      title: "Web Application Security & Hardening",
      issuer: "Open Web Security Institute",
      kind: "Certificate",
      issueDate: "2025-11",
      expiryDate: null,
      credentialId: "OWSI-SEC-4190",
      credentialUrl: "https://owasp.org",
      fileUrl: "/demo/cert-security.svg",
      fileType: "image",
      skills: ["OWASP Top 10", "AuthN / AuthZ", "CSP", "Secure Uploads"],
      description:
        "Comprehensive certification covering threat modeling, session hardening, injection prevention, and secure API design.",
      featured: true,
      createdAt: "2025-11-05T10:00:00.000Z",
      updatedAt: "2025-11-05T10:00:00.000Z",
    },
    {
      id: "cert-hackathon-award",
      title: "Best Mobile Product — Civic Tech Buildathon",
      issuer: "Global Builders Summit",
      kind: "Award",
      issueDate: "2025-07",
      expiryDate: null,
      credentialId: "GBS-2025-01",
      credentialUrl: null,
      fileUrl: "/demo/cert-award.svg",
      fileType: "image",
      skills: ["Mobile UX", "Rapid Prototyping", "Civic Tech"],
      description:
        "1st Place out of 140 teams for building an offline community disaster-response coordination app in 48 hours.",
      featured: false,
      createdAt: "2025-07-14T10:00:00.000Z",
      updatedAt: "2025-07-14T10:00:00.000Z",
    },
  ];

  const wishes: SystemWish[] = [
    {
      id: "wish-001",
      ticketCode: "WSH-001",
      title: "Offline-First Field Checklist & Photo Audit App",
      platform: "Mobile App (iOS & Android)",
      category: "Business Operations",
      problemStatement:
        "Our maintenance inspectors regularly lose cell reception in basements and remote warehouses. Paper clipboards get lost, and existing apps crash or erase photos when offline.",
      keyFeatures: [
        "Work completely offline with queued background sync",
        "Annotated photo evidence attached per checklist item",
        "One-tap branded PDF report export for clients",
      ],
      targetAudience: "Property inspectors, field technicians, and operations managers",
      urgency: "Urgent Problem",
      visibility: "public",
      submitterName: "Marco D.",
      contactEmail: null,
      status: "Built",
      upvotes: 24,
      ownerNote:
        "Shipped as Atlas Field Ops! Thank you for the super clear workflow breakdown — check out the live case study in the Projects archive.",
      builtProjectId: "proj-ledger-atlas",
      builtUrl: "https://example.com/atlas",
      createdAt: "2026-06-02T14:20:00.000Z",
      updatedAt: "2026-08-12T11:00:00.000Z",
    },
    {
      id: "wish-002",
      ticketCode: "WSH-002",
      title: "Split-Shift & Micro-Bakery Order Queue Tracker",
      platform: "Web + Mobile Suite",
      category: "Business Operations",
      problemStatement:
        "Home bakers and micro-cafes take pre-orders across Instagram DMs, Messenger, and spreadsheets, leading to missed pickup windows and ingredient miscalculations.",
      keyFeatures: [
        "Shareable weekly menu drop link with live slot limits",
        "Auto-calculated total baking prep list (flour, trays, boxes)",
        "SMS / email pickup reminder checklist on mobile",
      ],
      targetAudience: "Independent micro-bakers, small food makers, and weekend pop-ups",
      urgency: "Really Need This",
      visibility: "public",
      submitterName: "Clara S.",
      contactEmail: null,
      status: "In Progress",
      upvotes: 19,
      ownerNote:
        "Love this problem! Currently prototyping the weekly drop-slot engine and ingredient rollup calculator. Targeting a beta release next month.",
      builtProjectId: null,
      builtUrl: null,
      createdAt: "2026-09-18T08:40:00.000Z",
      updatedAt: "2026-10-05T16:15:00.000Z",
    },
    {
      id: "wish-003",
      ticketCode: "WSH-003",
      title: "Smart Medication & Caregiver Handoff Companion",
      platform: "Mobile App (iOS & Android)",
      category: "Health & Wellness",
      problemStatement:
        "When siblings share caretaking duties for aging parents, nobody is 100% sure whether the evening blood-pressure dose was already given or when refills run low.",
      keyFeatures: [
        "Shared family timeline showing who logged each dose",
        "Gentle escalation alert if a critical dose is overdue",
        "Low-refill countdown and doctor visit summary sheet",
      ],
      targetAudience: "Family caregivers managing medications for loved ones",
      urgency: "Urgent Problem",
      visibility: "public",
      submitterName: "Hannah R.",
      contactEmail: null,
      status: "Reviewing",
      upvotes: 15,
      ownerNote:
        "Evaluating privacy-first architecture and large-type accessible controls for older adults & family groups.",
      builtProjectId: null,
      builtUrl: null,
      createdAt: "2026-10-01T12:10:00.000Z",
      updatedAt: "2026-10-10T09:30:00.000Z",
    },
    {
      id: "wish-004",
      ticketCode: "WSH-004",
      title: "Local Neighborhood Tool & Gear Lending Library",
      platform: "Web Application",
      category: "Community & Social",
      problemStatement:
        "Everyone on the same block buys a pressure washer, ladder, or sewing machine they only use twice a year. A simple trusted-circle borrowing ledger would save money and space.",
      keyFeatures: [
        "Invite-only neighborhood catalog with photos & condition notes",
        "Simple borrow calendar & return reminder pings",
        "Zero-fee community trust badges",
      ],
      targetAudience: "Apartment buildings, campuses, and neighborhood groups",
      urgency: "Nice to Have",
      visibility: "public",
      submitterName: "Devon K.",
      contactEmail: null,
      status: "Submitted",
      upvotes: 11,
      ownerNote: null,
      builtProjectId: null,
      builtUrl: null,
      createdAt: "2026-10-12T17:05:00.000Z",
      updatedAt: "2026-10-12T17:05:00.000Z",
    },
  ];

  return {
    profile,
    projects,
    certificates,
    wishes,
    wishVotes: {},
    nextWishSeq: 5,
  };
}
