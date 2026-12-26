"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  Download,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageSquareText,
  Moon,
  Search,
  Smartphone,
  Sparkles,
  Sun,
  Terminal,
  Trophy,
} from "lucide-react";
import { CertificateModal } from "@/components/CertificateModal";
import { ProjectModal } from "@/components/ProjectModal";
import { useTheme } from "@/components/ThemeProvider";
import { WishComposerModal } from "@/components/WishComposerModal";
import { WishDetailModal } from "@/components/WishDetailModal";
import {
  CERTIFICATE_KINDS,
  PROJECT_CATEGORIES,
  WISH_PLATFORMS,
  type Certificate,
  type PortfolioSnapshot,
  type Project,
  type PublicSystemWish,
  type WishPlatform,
  type WishStatus,
  type WishVisibility,
} from "@/types/portfolio";

interface PortfolioExperienceProps {
  initialData: PortfolioSnapshot;
}

const WISH_STATUS_STYLES: Record<
  Exclude<WishStatus, "Archived">,
  { bg: string; text: string; dot: string }
> = {
  Submitted: {
    bg: "bg-[var(--bg-subtle)]",
    text: "text-[var(--ink-secondary)]",
    dot: "bg-[var(--ink-muted)]",
  },
  Reviewing: {
    bg: "bg-[var(--slate-soft)]",
    text: "text-[var(--slate-info)]",
    dot: "bg-[var(--slate-info)]",
  },
  "In Progress": {
    bg: "bg-[var(--accent-soft)]",
    text: "text-[var(--accent)]",
    dot: "bg-[var(--accent)]",
  },
  Built: {
    bg: "bg-[var(--sage-soft)]",
    text: "text-[var(--sage)]",
    dot: "bg-[var(--sage)]",
  },
};

function getPlatformIcon(platform: WishPlatform) {
  switch (platform) {
    case "Web Application":
      return Globe;
    case "Mobile App (iOS & Android)":
      return Smartphone;
    case "Web + Mobile Suite":
      return Layers;
    case "AI / Automation Tool":
      return Sparkles;
    case "Browser Extension / CLI":
      return Terminal;
  }
}

export function PortfolioExperience({ initialData }: PortfolioExperienceProps) {
  const { theme, toggleTheme } = useTheme();
  const { profile, projects, certificates } = initialData;

  const [wishes, setWishes] = useState<PublicSystemWish[]>(initialData.wishes);
  const [projectCategory, setProjectCategory] = useState<string>("All");
  const [projectQuery, setProjectQuery] = useState("");
  const [certKind, setCertKind] = useState<string>("All");
  const [wishPlatformFilter, setWishPlatformFilter] = useState<string>("All");
  const [wishStatusFilter, setWishStatusFilter] = useState<string>("All");
  const [wishSort, setWishSort] = useState<"top" | "newest">("top");

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [selectedWishId, setSelectedWishId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [upvotingIds, setUpvotingIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const projectsById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const wishesById = useMemo(
    () => new Map(wishes.map((w) => [w.id, w])),
    [wishes]
  );

  const selectedWish = selectedWishId ? wishesById.get(selectedWishId) ?? null : null;

  const filteredProjects = useMemo(() => {
    const q = projectQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (projectCategory !== "All" && p.category !== projectCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, projectCategory, projectQuery]);

  const filteredCerts = useMemo(() => {
    if (certKind === "All") return certificates;
    return certificates.filter((c) => c.kind === certKind);
  }, [certificates, certKind]);

  const wishPipelineCounts = useMemo(() => {
    const counts = { Submitted: 0, Reviewing: 0, "In Progress": 0, Built: 0 };
    for (const w of wishes) {
      if (w.status in counts) {
        counts[w.status as keyof typeof counts] += 1;
      }
    }
    return counts;
  }, [wishes]);

  const filteredWishes = useMemo(() => {
    const list = wishes.filter((w) => {
      if (wishPlatformFilter !== "All" && w.platform !== wishPlatformFilter) return false;
      if (wishStatusFilter !== "All" && w.status !== wishStatusFilter) return false;
      return true;
    });
    if (wishSort === "newest") {
      return list.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list.toSorted(
      (a, b) => b.upvotes - a.upvotes || b.createdAt.localeCompare(a.createdAt)
    );
  }, [wishes, wishPlatformFilter, wishStatusFilter, wishSort]);

  const spotlightWish = useMemo(() => {
    return (
      wishes.find((w) => w.status === "In Progress") ||
      wishes.find((w) => w.status === "Submitted" || w.status === "Reviewing") ||
      wishes[0] ||
      null
    );
  }, [wishes]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3600);
  };

  const handleToggleUpvote = async (wishId: string) => {
    if (upvotingIds[wishId]) return;
    const prev = wishesById.get(wishId);
    if (!prev) return;

    setUpvotingIds((m) => ({ ...m, [wishId]: true }));
    setWishes((list) =>
      list.map((w) =>
        w.id === wishId
          ? {
              ...w,
              hasUpvoted: !w.hasUpvoted,
              upvotes: Math.max(0, w.upvotes + (w.hasUpvoted ? -1 : 1)),
            }
          : w
      )
    );

    try {
      const res = await fetch(`/api/wishes/${encodeURIComponent(wishId)}/upvote`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upvote failed");
      }
      setWishes((list) =>
        list.map((w) =>
          w.id === wishId
            ? { ...w, upvotes: data.upvotes, hasUpvoted: data.hasUpvoted }
            : w
        )
      );
    } catch {
      // Rollback optimistic update
      setWishes((list) => list.map((w) => (w.id === wishId ? prev : w)));
      showToast("Could not register upvote right now. Please try again.");
    } finally {
      setUpvotingIds((m) => ({ ...m, [wishId]: false }));
    }
  };

  const handleWishCreated = (
    wish: PublicSystemWish | null,
    ticketCode: string,
    visibility: WishVisibility
  ) => {
    if (wish && visibility === "public") {
      setWishes((prev) => [wish, ...prev]);
      showToast(`${ticketCode} added to the Community Wishboard.`);
    } else {
      showToast(`${ticketCode} delivered privately to the creator.`);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Sticky Editorial Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <a href="#top" className="group flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] font-editorial text-sm font-semibold text-[var(--ink-primary)] transition group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
              {profile.monogram}
            </span>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold leading-none text-[var(--ink-primary)]">
                {profile.displayName}
              </p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                Editorial Portfolio
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-6 text-sm text-[var(--ink-secondary)] md:flex">
            <a href="#projects" className="transition hover:text-[var(--ink-primary)]">
              Projects
            </a>
            <a href="#credentials" className="transition hover:text-[var(--ink-primary)]">
              Credentials
            </a>
            <a
              href="#wishboard"
              className="inline-flex items-center gap-1.5 transition hover:text-[var(--ink-primary)]"
            >
              <span>Wishboard</span>
              <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                {wishes.length}
              </span>
            </a>
            <a href="#about" className="transition hover:text-[var(--ink-primary)]">
              About
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] sm:px-4"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Wish a System</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              aria-label={theme === "dark" ? "Switch to light editorial theme" : "Switch to dark editorial theme"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              title="Owner Admin Studio"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Studio</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast ? (
        <div className="fixed right-5 bottom-5 z-50 animate-editorial-in rounded-xl border border-[var(--border-strong)] bg-[var(--ink-primary)] px-4 py-3 text-sm text-[var(--bg-canvas)] shadow-xl">
          {toast}
        </div>
      ) : null}

      <main id="top" className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* ================================================================
            EDITORIAL HERO & LIVING STUDIO DOSSIER
        ================================================================ */}
        <section className="editorial-paper-grid relative border-b border-[var(--border-hairline)] py-14 sm:py-20">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Statement */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                <span className="h-2 w-2 rounded-full bg-[var(--sage)]" />
                <span>{profile.availability || "Portfolio Archive Live"}</span>
              </div>

              <h1 className="mt-6 font-editorial text-4xl font-medium leading-[1.08] tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-[3.5rem]">
                {profile.headline}
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
                {profile.bio}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5 text-[var(--ink-primary)]">
                  <Briefcase className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {profile.role}
                </span>
                {profile.location ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.location}
                  </span>
                ) : null}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#projects"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-canvas)] transition hover:opacity-90"
                >
                  Explore Projects
                  <ArrowUpRight className="h-4 w-4" />
                </a>

                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-6 py-3 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-white"
                >
                  <Sparkles className="h-4 w-4" />
                  Suggest a System to Build
                </button>

                {profile.resumeUrl ? (
                  <a
                    href={profile.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
                  >
                    <Download className="h-4 w-4" />
                    Resume PDF
                  </a>
                ) : null}
              </div>

              {/* Social Links Row */}
              <div className="mt-7 flex flex-wrap items-center gap-4 text-xs font-mono text-[var(--ink-muted)]">
                {profile.email ? (
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex items-center gap-1.5 transition hover:text-[var(--accent)]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {profile.email}
                  </a>
                ) : null}
                {profile.githubUrl ? (
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-[var(--ink-primary)]"
                  >
                    GitHub ↗
                  </a>
                ) : null}
                {profile.linkedinUrl ? (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-[var(--ink-primary)]"
                  >
                    LinkedIn ↗
                  </a>
                ) : null}
                {profile.xUrl ? (
                  <a
                    href={profile.xUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-[var(--ink-primary)]"
                  >
                    X / Twitter ↗
                  </a>
                ) : null}
              </div>
            </div>

            {/* Right Editorial Studio Dossier Card */}
            <div className="space-y-4 lg:col-span-5">
              <div className="studio-card rounded-2xl p-6">
                <div className="flex items-center gap-4">
                  {profile.avatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="h-16 w-16 rounded-2xl border border-[var(--border-hairline)] object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] font-editorial text-2xl font-medium text-[var(--ink-primary)]">
                      {profile.monogram}
                    </div>
                  )}
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-muted)]">
                      Archive Index
                    </p>
                    <p className="font-editorial text-xl text-[var(--ink-primary)]">
                      {profile.displayName}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-5">
                  <a
                    href="#projects"
                    className="rounded-xl bg-[var(--bg-subtle)] p-3.5 transition hover:bg-[var(--bg-elevated)]"
                  >
                    <p className="font-editorial text-3xl text-[var(--ink-primary)]">
                      {String(projects.length).padStart(2, "0")}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      Projects Shipped
                    </p>
                  </a>
                  <a
                    href="#credentials"
                    className="rounded-xl bg-[var(--bg-subtle)] p-3.5 transition hover:bg-[var(--bg-elevated)]"
                  >
                    <p className="font-editorial text-3xl text-[var(--ink-primary)]">
                      {String(certificates.length).padStart(2, "0")}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      Certificates
                    </p>
                  </a>
                  <a
                    href="#wishboard"
                    className="rounded-xl bg-[var(--bg-subtle)] p-3.5 transition hover:bg-[var(--bg-elevated)]"
                  >
                    <p className="font-editorial text-3xl text-[var(--accent)]">
                      {String(wishes.length).padStart(2, "0")}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      Public Wishes
                    </p>
                  </a>
                  <a
                    href="#wishboard"
                    className="rounded-xl bg-[var(--sage-soft)] p-3.5 transition hover:opacity-90"
                  >
                    <p className="font-editorial text-3xl text-[var(--sage)]">
                      {String(wishPipelineCounts.Built).padStart(2, "0")}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-[var(--sage)]">
                      Wishes Built
                    </p>
                  </a>
                </div>
              </div>

              {/* Live Wishboard Spotlight inside Hero */}
              {spotlightWish ? (
                <div className="studio-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
                      Active Community Wish · {spotlightWish.ticketCode}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                      {spotlightWish.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedWishId(spotlightWish.id)}
                    className="mt-2 block text-left font-editorial text-lg leading-snug text-[var(--ink-primary)] hover:text-[var(--accent)]"
                  >
                    {spotlightWish.title}
                  </button>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {spotlightWish.problemStatement}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleToggleUpvote(spotlightWish.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                        spotlightWish.hasUpvoted
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent)]"
                      }`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                      {spotlightWish.upvotes} Upvotes
                    </button>
                    <a
                      href="#wishboard"
                      className="font-mono text-xs text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                    >
                      Browse all wishes →
                    </a>
                  </div>
                </div>
              ) : (
                <div className="studio-card rounded-2xl p-5">
                  <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
                    System Wishboard · Open
                  </span>
                  <p className="mt-2 font-editorial text-lg leading-snug text-[var(--ink-primary)]">
                    Have a web or mobile app idea you want built?
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Be the first to pitch a system on the live Wishboard — publicly for community
                    upvotes, or privately straight to my inbox.
                  </p>
                  <button
                    type="button"
                    onClick={() => setComposerOpen(true)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Make the First Wish
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ================================================================
            01 / INTERACTIVE PROJECTS ARCHIVE
        ================================================================ */}
        <section id="projects" className="border-b border-[var(--border-hairline)] py-16 sm:py-20">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                01 / Selected Archive
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                Projects &amp; Engineered Systems
              </h2>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={projectQuery}
                onChange={(e) => setProjectQuery(e.target.value)}
                placeholder="Search title or tech stack..."
                className="studio-input w-full rounded-full py-2 pr-4 pl-10 text-sm"
                aria-label="Search projects"
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            {["All", ...PROJECT_CATEGORIES].map((cat) => {
              const active = projectCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setProjectCategory(cat)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredProjects.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-[var(--border-strong)] p-12 text-center">
              <p className="font-editorial text-xl text-[var(--ink-primary)]">
                {projects.length === 0
                  ? "No projects published yet."
                  : "No projects match that filter."}
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {projects.length === 0
                  ? "Upload your first project with screenshots and live links from Admin Studio."
                  : "Try clearing your search or choosing another category."}
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {filteredProjects.map((project, idx) => {
                const isHeroFeature = idx === 0 && project.featured;
                const linkedWish = project.fulfilledWishId
                  ? wishesById.get(project.fulfilledWishId)
                  : null;

                return (
                  <article
                    key={project.id}
                    className={`studio-card studio-card-interactive group flex flex-col overflow-hidden rounded-2xl ${
                      isHeroFeature ? "md:col-span-2 md:grid md:grid-cols-12" : ""
                    }`}
                  >
                    {/* Cover Visual */}
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className={`relative block overflow-hidden bg-[var(--bg-subtle)] text-left ${
                        isHeroFeature ? "md:col-span-7" : "aspect-[16/10] w-full"
                      }`}
                    >
                      {project.coverUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={project.coverUrl}
                          alt={project.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full min-h-[220px] items-center justify-center font-editorial text-3xl text-[var(--ink-muted)]">
                          {project.title}
                        </div>
                      )}
                      {linkedWish ? (
                        <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-primary)]/90 px-3 py-1 font-mono text-[11px] font-medium text-[var(--bg-canvas)] backdrop-blur-xs">
                          <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                          Built from Wish {linkedWish.ticketCode}
                        </span>
                      ) : null}
                    </button>

                    {/* Content */}
                    <div
                      className={`flex flex-1 flex-col justify-between p-6 ${
                        isHeroFeature ? "md:col-span-5 md:p-7" : ""
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
                          <span className="uppercase tracking-wider">{project.category}</span>
                          <span>
                            {project.year} · {project.status}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="mt-2.5 block text-left font-editorial text-2xl font-medium text-[var(--ink-primary)] transition group-hover:text-[var(--accent)]"
                        >
                          {project.title}
                        </button>

                        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {project.tagline}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {project.techStack.slice(0, 5).map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)] transition hover:text-[var(--accent)]"
                        >
                          Inspect Case Study
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>

                        <div className="flex items-center gap-3">
                          {project.repoUrl ? (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[var(--ink-muted)] transition hover:text-[var(--ink-primary)]"
                              aria-label={`${project.title} source repository`}
                              title="Source Code"
                            >
                              <Code2 className="h-4 w-4" />
                            </a>
                          ) : null}
                          {project.liveUrl ? (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-xs text-[var(--accent)] hover:underline"
                            >
                              Live ↗
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ================================================================
            02 / CREDENTIALS, CERTIFICATES & AWARDS VAULT
        ================================================================ */}
        <section
          id="credentials"
          className="border-b border-[var(--border-hairline)] py-16 sm:py-20"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                02 / Verified Vault
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                Certificates, Awards &amp; Credentials
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {["All", ...CERTIFICATE_KINDS].map((kind) => {
                const active = certKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setCertKind(kind)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {kind}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredCerts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-[var(--border-strong)] p-12 text-center">
              <Award className="mx-auto h-8 w-8 text-[var(--accent)]/70" />
              <p className="mt-3 font-editorial text-xl text-[var(--ink-primary)]">
                {certificates.length === 0
                  ? "Credentials vault is ready."
                  : "No credentials in this category yet."}
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {certificates.length === 0
                  ? "Verified certificates, awards, and PDFs uploaded via Admin Studio will appear here automatically."
                  : "Choose another credential type or view All."}
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCerts.map((cert) => (
                <article
                  key={cert.id}
                  className="studio-card studio-card-interactive flex flex-col overflow-hidden rounded-2xl"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCert(cert)}
                    className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-left"
                  >
                    {cert.fileUrl && cert.fileType !== "pdf" ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={cert.fileUrl}
                        alt={cert.title}
                        className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                        {cert.fileType === "pdf" ? (
                          <FileText className="h-10 w-10 text-[var(--accent)]" />
                        ) : (
                          <Award className="h-10 w-10 text-[var(--accent)]" />
                        )}
                        <span className="font-mono text-xs text-[var(--ink-secondary)]">
                          {cert.fileType === "pdf"
                            ? "Click to open PDF Certificate"
                            : "Verified Credential Record"}
                        </span>
                      </div>
                    )}
                    <span className="absolute top-3 right-3 rounded-full bg-[var(--bg-surface)]/95 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-primary)] shadow-xs">
                      {cert.kind}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {cert.issuer} · {cert.issueDate}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedCert(cert)}
                        className="mt-1.5 block text-left font-editorial text-xl font-medium leading-snug text-[var(--ink-primary)] hover:text-[var(--accent)]"
                      >
                        {cert.title}
                      </button>
                      {cert.description ? (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {cert.description}
                        </p>
                      ) : null}
                      {cert.skills.length > 0 ? (
                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {cert.skills.slice(0, 4).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-secondary)]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCert(cert)}
                        className="text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent)]"
                      >
                        Inspect Document →
                      </button>
                      {cert.credentialUrl ? (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-[11px] text-[var(--sage)] hover:underline"
                        >
                          Verify ↗
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ================================================================
            03 / HYBRID COMMUNITY SYSTEM WISHBOARD
        ================================================================ */}
        <section
          id="wishboard"
          className="border-b border-[var(--border-hairline)] py-16 sm:py-20"
        >
          {/* Editorial Feature Callout Banner */}
          <div className="studio-card relative overflow-hidden rounded-3xl p-7 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                  03 / Interactive System Wishboard
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                  Wish a Web or Mobile Application into Reality.
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                  Have a workflow headache, community tool, or dream mobile app that doesn’t exist yet?
                  Pitch it here! Publish it <strong>publicly</strong> so others can upvote it and watch
                  progress from review to launch — or submit it <strong>privately</strong> straight to
                  my Studio Inbox.
                </p>
              </div>

              <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[var(--accent-hover)]"
                >
                  <Sparkles className="h-4 w-4" />
                  Make a System Wish
                </button>
                <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                  Supports Public Board &amp; Confidential Private Pitches
                </p>
              </div>
            </div>

            {/* Live Pipeline Strip */}
            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-4">
              {(["Submitted", "Reviewing", "In Progress", "Built"] as const).map((status) => {
                const st = WISH_STATUS_STYLES[status];
                const active = wishStatusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() =>
                      setWishStatusFilter((prev) => (prev === status ? "All" : status))
                    }
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                      <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                      {status}
                    </span>
                    <span className="font-mono text-sm font-bold text-[var(--ink-primary)]">
                      {wishPipelineCounts[status]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wishboard Filter & Sort Controls */}
          <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              {["All", ...WISH_PLATFORMS].map((plat) => {
                const active = wishPlatformFilter === plat;
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => setWishPlatformFilter(plat)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {plat === "Mobile App (iOS & Android)" ? "Mobile App" : plat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto">
              <span className="font-mono text-xs text-[var(--ink-muted)]">Sort:</span>
              <button
                type="button"
                onClick={() => setWishSort("top")}
                className={`rounded-full px-3 py-1 font-mono text-xs transition ${
                  wishSort === "top"
                    ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                Top Upvoted
              </button>
              <button
                type="button"
                onClick={() => setWishSort("newest")}
                className={`rounded-full px-3 py-1 font-mono text-xs transition ${
                  wishSort === "newest"
                    ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                Newest
              </button>
            </div>
          </div>

          {/* Wish Cards Grid */}
          {filteredWishes.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[var(--border-strong)] p-12 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-[var(--accent)]" />
              <p className="mt-3 font-editorial text-2xl text-[var(--ink-primary)]">
                {wishes.length === 0
                  ? "Be the first to wish a system into existence."
                  : "No public wishes match this filter."}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">
                {wishes.length === 0
                  ? "Have an idea for a web app, mobile app, or workflow tool? Pitch it publicly on the board or privately to my inbox."
                  : "Reset your filters or pitch a brand-new system idea."}
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  <Sparkles className="h-4 w-4" />
                  Make a System Wish
                </button>
                {wishes.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setWishPlatformFilter("All");
                      setWishStatusFilter("All");
                    }}
                    className="rounded-full border border-[var(--border-strong)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Reset filters
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 lg:grid-cols-2">
              {filteredWishes.map((wish) => {
                const PlatIcon = getPlatformIcon(wish.platform);
                const statusStyle =
                  WISH_STATUS_STYLES[
                    wish.status === "Archived" ? "Submitted" : wish.status
                  ];
                const builtProject = wish.builtProjectId
                  ? projectsById.get(wish.builtProjectId)
                  : null;

                return (
                  <article
                    key={wish.id}
                    className="studio-card studio-card-interactive flex gap-4 rounded-2xl p-5 sm:p-6"
                  >
                    {/* Tactile Upvote Column */}
                    <button
                      type="button"
                      onClick={() => handleToggleUpvote(wish.id)}
                      disabled={Boolean(upvotingIds[wish.id])}
                      aria-pressed={wish.hasUpvoted}
                      aria-label={`Upvote ${wish.title}`}
                      className={`flex h-fit min-w-[54px] shrink-0 flex-col items-center rounded-xl border px-2.5 py-2.5 transition ${
                        wish.hasUpvoted
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent)]"
                      }`}
                    >
                      <ArrowUp className="h-4 w-4" />
                      <span className="mt-0.5 font-mono text-sm font-bold">
                        {wish.upvotes}
                      </span>
                    </button>

                    {/* Wish Body */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
                          {wish.ticketCode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${statusStyle.bg} ${statusStyle.text}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                          {wish.status}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                          <PlatIcon className="h-3 w-3" />
                          {wish.platform}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedWishId(wish.id)}
                        className="mt-2.5 block text-left font-editorial text-xl font-medium leading-snug text-[var(--ink-primary)] transition hover:text-[var(--accent)]"
                      >
                        {wish.title}
                      </button>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {wish.problemStatement}
                      </p>

                      {wish.keyFeatures.length > 0 ? (
                        <ul className="mt-3 space-y-1">
                          {wish.keyFeatures.slice(0, 3).map((feat, i) => (
                            <li
                              key={`${i}-${feat.slice(0, 12)}`}
                              className="flex items-start gap-2 text-xs text-[var(--ink-secondary)]"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]/80" />
                              <span className="line-clamp-1">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      {wish.ownerNote ? (
                        <div className="mt-3.5 rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--sage)]">
                            <MessageSquareText className="h-3 w-3" />
                            Creator Note
                          </span>
                          <p className="mt-1 line-clamp-2 text-[var(--ink-primary)]">
                            {wish.ownerNote}
                          </p>
                        </div>
                      ) : null}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          By {wish.submitterName} · {wish.category}
                        </span>
                        <div className="flex items-center gap-3">
                          {builtProject ? (
                            <button
                              type="button"
                              onClick={() => setSelectedProject(builtProject)}
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--sage)] hover:underline"
                            >
                              View Built App ↗
                            </button>
                          ) : wish.builtUrl ? (
                            <a
                              href={wish.builtUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--sage)] hover:underline"
                            >
                              Live App ↗
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setSelectedWishId(wish.id)}
                            className="text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent)]"
                          >
                            Details →
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ================================================================
            04 / CAPABILITIES, SKILLS & EXPERIENCE TIMELINE
        ================================================================ */}
        <section id="about" className="py-16 sm:py-20">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
            04 / Craft &amp; Background
          </p>
          <h2 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            Capabilities &amp; Experience
          </h2>

          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            {/* Skills Matrix */}
            <div
              className={
                profile.experiences.length > 0
                  ? "space-y-5 lg:col-span-5"
                  : "grid gap-5 sm:grid-cols-3 lg:col-span-12"
              }
            >
              {profile.skills.map((group) => (
                <div key={group.id} className="studio-card rounded-2xl p-5">
                  <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
                    {group.category}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {group.items.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Experience Timeline */}
            {profile.experiences.length > 0 ? (
              <div className="space-y-4 lg:col-span-7">
                {profile.experiences.map((exp) => {
                  const Icon =
                    exp.type === "education"
                      ? GraduationCap
                      : exp.type === "milestone"
                        ? Trophy
                        : Briefcase;
                  return (
                    <div
                      key={exp.id}
                      className="studio-card flex gap-4 rounded-2xl p-5 sm:p-6"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-editorial text-xl font-medium text-[var(--ink-primary)]">
                            {exp.role}
                          </h3>
                          <span className="font-mono text-xs text-[var(--ink-muted)]">
                            {exp.period}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm font-medium text-[var(--accent)]">
                          {exp.organization}
                        </p>
                        {exp.summary ? (
                          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {exp.summary}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </section>
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="font-editorial text-lg text-[var(--ink-primary)]">
              {profile.displayName} — Editorial Portfolio Studio
            </p>
            <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
              Built with Next.js · Ready for Vercel Cloud Storage &amp; Local Studio Mode
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              + Wish a System
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3.5 py-1.5 font-mono text-xs text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <Lock className="h-3 w-3" />
              Admin Studio
            </Link>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <ProjectModal
        project={selectedProject}
        linkedWish={
          selectedProject?.fulfilledWishId
            ? wishesById.get(selectedProject.fulfilledWishId) ?? null
            : null
        }
        onClose={() => setSelectedProject(null)}
      />

      <CertificateModal
        certificate={selectedCert}
        onClose={() => setSelectedCert(null)}
      />

      <WishDetailModal
        wish={selectedWish}
        builtProject={
          selectedWish?.builtProjectId
            ? projectsById.get(selectedWish.builtProjectId) ?? null
            : null
        }
        onClose={() => setSelectedWishId(null)}
        onToggleUpvote={handleToggleUpvote}
        onOpenProject={(proj) => setSelectedProject(proj)}
      />

      <WishComposerModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        onWishCreated={handleWishCreated}
      />
    </div>
  );
}
