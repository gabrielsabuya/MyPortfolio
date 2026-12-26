"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Award,
  Database,
  Eye,
  EyeOff,
  FolderKanban,
  HardDrive,
  Lock,
  LogOut,
  Mail,
  Moon,
  ShieldAlert,
  Sparkles,
  Sun,
  UserCircle2,
} from "lucide-react";
import { AdminCertificatesPanel } from "@/components/admin/AdminCertificatesPanel";
import { AdminProfilePanel } from "@/components/admin/AdminProfilePanel";
import { AdminProjectsPanel } from "@/components/admin/AdminProjectsPanel";
import { AdminWishesPanel } from "@/components/admin/AdminWishesPanel";
import { useTheme } from "@/components/ThemeProvider";
import type {
  Certificate,
  Profile,
  Project,
  StorageStatus,
  SystemWish,
} from "@/types/portfolio";

interface AdminBootstrapData {
  adminEmail: string | null;
  profile: Profile;
  projects: Project[];
  certificates: Certificate[];
  wishes: SystemWish[];
  storage: StorageStatus;
}

interface AdminStudioProps {
  initialAuthenticated: boolean;
  initialUsingDefaultDevPasscode: boolean;
  initialData: AdminBootstrapData | null;
}

type AdminTab = "projects" | "certificates" | "wishes" | "profile";

export function AdminStudio({
  initialAuthenticated,
  initialUsingDefaultDevPasscode,
  initialData,
}: AdminStudioProps) {
  const { theme, toggleTheme } = useTheme();
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [email, setEmail] = useState("");
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("projects");
  const [adminEmail, setAdminEmail] = useState<string | null>(
    initialData?.adminEmail ?? null
  );
  const [profile, setProfile] = useState<Profile | null>(initialData?.profile ?? null);
  const [projects, setProjects] = useState<Project[]>(initialData?.projects ?? []);
  const [certificates, setCertificates] = useState<Certificate[]>(
    initialData?.certificates ?? []
  );
  const [wishes, setWishes] = useState<SystemWish[]>(initialData?.wishes ?? []);
  const [storage, setStorage] = useState<StorageStatus | null>(
    initialData?.storage ?? null
  );
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const hydrateAdminData = async () => {
    const [profileRes, projRes, certRes, wishRes, sessionRes] = await Promise.all([
      fetch("/api/profile"),
      fetch("/api/projects"),
      fetch("/api/certificates"),
      fetch("/api/wishes?scope=admin"),
      fetch("/api/auth/session"),
    ]);

    const [profileJson, projJson, certJson, wishJson, sessionJson] = await Promise.all([
      profileRes.json(),
      projRes.json(),
      certRes.json(),
      wishRes.json(),
      sessionRes.json(),
    ]);

    if (profileJson.profile) setProfile(profileJson.profile);
    if (Array.isArray(projJson.projects)) setProjects(projJson.projects);
    if (Array.isArray(certJson.certificates)) setCertificates(certJson.certificates);
    if (Array.isArray(wishJson.wishes)) setWishes(wishJson.wishes);
    if (sessionJson.storage) setStorage(sessionJson.storage);
    if (sessionJson.adminEmail) setAdminEmail(sessionJson.adminEmail);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid admin email or passcode.");
        return;
      }

      setPasscode("");
      await hydrateAdminData();
      setAuthenticated(true);
    } catch {
      setLoginError("Could not reach login endpoint.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setAuthenticated(false);
    setAdminEmail(null);
    setProfile(null);
    setWishes([]);
  };

  if (!authenticated) {
    return (
      <div className="editorial-paper-grid flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-5 py-12">
        <div className="mb-6 flex w-full max-w-md items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--ink-secondary)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="studio-card w-full max-w-md rounded-3xl p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Lock className="h-5 w-5" />
          </div>

          <p className="mt-5 font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
            Owner Workspace
          </p>
          <h1 className="mt-1 font-editorial text-3xl text-[var(--ink-primary)]">
            Admin Studio Sign In
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Sign in with your admin email and Studio passcode to upload projects,
            certificates, update your profile &amp; resume, and manage visitor wishes.
          </p>

          {initialUsingDefaultDevPasscode ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--amber-warn)]/35 bg-[var(--amber-soft)] p-3.5 text-xs text-[var(--ink-primary)]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amber-warn)]" />
              <div>
                <p className="font-semibold">Local Dev Credentials Active</p>
                <p className="mt-0.5 text-[var(--ink-secondary)]">
                  Default local email is{" "}
                  <code className="rounded bg-[var(--bg-surface)] px-1 py-0.5 font-mono text-[11px] font-semibold">
                    gabrielsabuyabusiness@gmail.com
                  </code>{" "}
                  and passcode is{" "}
                  <code className="rounded bg-[var(--bg-surface)] px-1 py-0.5 font-mono text-[11px] font-semibold">
                    studio-2026
                  </code>
                  . Set <code className="font-mono">ADMIN_EMAIL</code>,{" "}
                  <code className="font-mono">ADMIN_PASSCODE</code> &amp;{" "}
                  <code className="font-mono">SESSION_SECRET</code> in Vercel env vars for
                  production.
                </p>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {loginError ? (
              <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {loginError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="studio-email"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  id="studio-email"
                  type="email"
                  required
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="studio-input w-full rounded-xl py-2.5 pr-3.5 pl-10 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="studio-passcode"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
              >
                Studio Passcode
              </label>
              <div className="relative">
                <input
                  id="studio-passcode"
                  type={showPasscode ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter passcode..."
                  className="studio-input w-full rounded-xl py-2.5 pr-10 pl-3.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loggingIn ? "Verifying..." : "Enter Admin Studio"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const newWishesCount = wishes.filter((w) => w.status === "Submitted").length;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Admin Topbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-mono text-xs text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Live Portfolio
            </Link>
            <div>
              <h1 className="font-editorial text-xl leading-none text-[var(--ink-primary)]">
                Admin Studio
              </h1>
              {adminEmail ? (
                <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                  {adminEmail}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {storage ? (
              <div className="hidden items-center gap-1.5 font-mono text-[11px] text-[var(--ink-muted)] md:flex">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1">
                  <Database className="h-3 w-3 text-[var(--accent)]" />
                  {storage.databaseMode === "neon-postgres"
                    ? "Neon Postgres"
                    : "Local JSON"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1">
                  <HardDrive className="h-3 w-3 text-[var(--sage)]" />
                  {storage.blobMode === "vercel-blob"
                    ? "Vercel Blob"
                    : "Local Uploads"}
                </span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs text-[var(--ink-secondary)] transition hover:border-red-400 hover:text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {notice ? (
        <div className="fixed right-5 bottom-5 z-50 animate-editorial-in rounded-xl bg-[var(--ink-primary)] px-4 py-3 text-sm text-[var(--bg-canvas)] shadow-xl">
          {notice}
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {storage?.usingDefaultDevPasscode ? (
          <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-[var(--amber-warn)]/35 bg-[var(--amber-soft)] px-4 py-3 text-xs text-[var(--ink-primary)]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--amber-warn)]" />
            <span>
              Running in <strong>Local Dev Mode</strong> with default passcode{" "}
              <code className="font-mono font-semibold">studio-2026</code>. Set{" "}
              <code className="font-mono">ADMIN_EMAIL</code>,{" "}
              <code className="font-mono">ADMIN_PASSCODE</code>, and{" "}
              <code className="font-mono">SESSION_SECRET</code> in Vercel Project Settings
              when deploying to production.
            </span>
          </div>
        ) : null}

        {/* Tabs */}
        <div className="mb-8 flex flex-wrap gap-2 border-b border-[var(--border-hairline)] pb-4">
          {(
            [
              {
                id: "projects",
                label: "Projects",
                count: projects.length,
                icon: FolderKanban,
              },
              {
                id: "certificates",
                label: "Certificates & Awards",
                count: certificates.length,
                icon: Award,
              },
              {
                id: "wishes",
                label: "Wishboard Inbox",
                count: wishes.length,
                badge: newWishesCount > 0 ? `${newWishesCount} new` : undefined,
                icon: Sparkles,
              },
              {
                id: "profile",
                label: "Profile, Skills & Resume",
                icon: UserCircle2,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {"count" in tab ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? "bg-[var(--bg-canvas)]/20 text-[var(--bg-canvas)]"
                        : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {tab.count}
                  </span>
                ) : null}
                {"badge" in tab && tab.badge ? (
                  <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] text-white">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {activeTab === "projects" ? (
          <AdminProjectsPanel
            projects={projects}
            wishes={wishes}
            onProjectsChange={setProjects}
            onNotice={showNotice}
          />
        ) : null}

        {activeTab === "certificates" ? (
          <AdminCertificatesPanel
            certificates={certificates}
            onCertificatesChange={setCertificates}
            onNotice={showNotice}
          />
        ) : null}

        {activeTab === "wishes" ? (
          <AdminWishesPanel
            wishes={wishes}
            projects={projects}
            onWishesChange={setWishes}
            onNotice={showNotice}
          />
        ) : null}

        {activeTab === "profile" && profile ? (
          <AdminProfilePanel
            profile={profile}
            onProfileChange={setProfile}
            onNotice={showNotice}
          />
        ) : null}
      </main>
    </div>
  );
}
