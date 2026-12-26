"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Globe,
  Layers,
  Lock,
  Plus,
  Smartphone,
  Sparkles,
  Terminal,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  WISH_CATEGORIES,
  WISH_PLATFORMS,
  WISH_URGENCIES,
  type PublicSystemWish,
  type WishCategory,
  type WishPlatform,
  type WishUrgency,
  type WishVisibility,
} from "@/types/portfolio";

interface WishComposerModalProps {
  open: boolean;
  onClose: () => void;
  onWishCreated: (wish: PublicSystemWish | null, ticketCode: string, visibility: WishVisibility) => void;
}

const PLATFORM_META: Record<WishPlatform, { short: string; icon: typeof Globe }> = {
  "Web Application": { short: "Web App", icon: Globe },
  "Mobile App (iOS & Android)": { short: "Mobile App", icon: Smartphone },
  "Web + Mobile Suite": { short: "Web + Mobile", icon: Layers },
  "AI / Automation Tool": { short: "AI / Automation", icon: Sparkles },
  "Browser Extension / CLI": { short: "Extension / CLI", icon: Terminal },
};

const QUICK_FEATURE_IDEAS = [
  "Offline mode & automatic sync",
  "Clean PDF / CSV export",
  "Mobile push reminders",
  "Role-based team sharing",
  "Instant search & filters",
];

export function WishComposerModal({
  open,
  onClose,
  onWishCreated,
}: WishComposerModalProps) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<WishPlatform>("Web Application");
  const [category, setCategory] = useState<WishCategory>("Productivity");
  const [problemStatement, setProblemStatement] = useState("");
  const [featureDraft, setFeatureDraft] = useState("");
  const [keyFeatures, setKeyFeatures] = useState<string[]>([]);
  const [targetAudience, setTargetAudience] = useState("");
  const [urgency, setUrgency] = useState<WishUrgency>("Really Need This");
  const [visibility, setVisibility] = useState<WishVisibility>("public");
  const [submitterName, setSubmitterName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    ticketCode: string;
    visibility: WishVisibility;
    title: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const resetForm = () => {
    setTitle("");
    setPlatform("Web Application");
    setCategory("Productivity");
    setProblemStatement("");
    setFeatureDraft("");
    setKeyFeatures([]);
    setTargetAudience("");
    setUrgency("Really Need This");
    setVisibility("public");
    setSubmitterName("");
    setContactEmail("");
    setError(null);
    setReceipt(null);
  };

  const addFeature = (text?: string) => {
    const val = (text ?? featureDraft).trim();
    if (!val || keyFeatures.length >= 6) return;
    if (keyFeatures.some((f) => f.toLowerCase() === val.toLowerCase())) {
      setFeatureDraft("");
      return;
    }
    setKeyFeatures((prev) => [...prev, val]);
    if (!text) setFeatureDraft("");
  };

  const removeFeature = (idx: number) => {
    setKeyFeatures((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalFeatures = featureDraft.trim()
      ? [...keyFeatures, featureDraft.trim()].slice(0, 6)
      : keyFeatures;

    if (finalFeatures.length === 0) {
      setError("Add at least one core feature you want this system to have.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          platform,
          category,
          problemStatement,
          keyFeatures: finalFeatures,
          targetAudience,
          urgency,
          visibility,
          submitterName,
          contactEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your wish.");
        return;
      }

      onWishCreated(data.wish ?? null, data.ticketCode, data.visibility);
      setReceipt({
        ticketCode: data.ticketCode,
        visibility: data.visibility,
        title,
      });
    } catch {
      setError("Network error while submitting your wish. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-composer-title"
      onClick={onClose}
    >
      <div
        className="animate-editorial-in relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-6 py-4 backdrop-blur-sm">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
              System Wish Forge
            </p>
            <h2
              id="wish-composer-title"
              className="font-editorial text-2xl font-medium text-[var(--ink-primary)]"
            >
              Wish a Web or Mobile System
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="rounded-full border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)]"
            aria-label="Close wish composer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {receipt ? (
          <div className="p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--sage-soft)] text-[var(--sage)]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="mt-4 font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
              Ticket {receipt.ticketCode} Logged
            </p>
            <h3 className="mt-2 font-editorial text-3xl text-[var(--ink-primary)]">
              Your wish is in the studio queue!
            </h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
              “{receipt.title}” has been{" "}
              {receipt.visibility === "public"
                ? "published to the Community Wishboard so visitors can upvote it and follow build updates."
                : "delivered privately to the creator's Studio Inbox — it won't appear on the public board."}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                className="rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
              >
                Back to Portfolio
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-[var(--border-strong)] px-5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
              >
                Submit Another Wish
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            {error ? (
              <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            ) : null}

            {/* Hybrid Visibility Selector */}
            <div>
              <label className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                Visibility Mode
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setVisibility("public")}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    visibility === "public"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Users
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      visibility === "public" ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      Public on Wishboard
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      Community can discover, upvote, and track status updates.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setVisibility("private")}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    visibility === "private"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Lock
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      visibility === "private" ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      Private to Creator
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      Confidential pitch visible only in the owner’s Admin Studio.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Platform Selector */}
            <div>
              <label className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                Target Platform
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {WISH_PLATFORMS.map((plat) => {
                  const Icon = PLATFORM_META[plat].icon;
                  const active = platform === plat;
                  return (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => setPlatform(plat)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{PLATFORM_META[plat].short}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title & Category */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="wish-title"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  System Name / Idea Title *
                </label>
                <input
                  id="wish-title"
                  type="text"
                  required
                  minLength={4}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Offline Campus Carpool & Ride-Split App"
                  className="studio-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="wish-category"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  Domain
                </label>
                <select
                  id="wish-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WishCategory)}
                  className="studio-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {WISH_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Problem & Dream Outcome */}
            <div>
              <label
                htmlFor="wish-problem"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
              >
                What Problem Should It Solve? *
              </label>
              <textarea
                id="wish-problem"
                required
                minLength={15}
                maxLength={2500}
                rows={4}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Describe the frustration today and how this web/mobile app should work if it existed..."
                className="studio-input w-full rounded-xl px-3.5 py-2.5 text-sm leading-relaxed"
              />
            </div>

            {/* Interactive Core Features Builder */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="wish-feature-input"
                  className="font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  Must-Have Features ({keyFeatures.length}/6) *
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  id="wish-feature-input"
                  type="text"
                  maxLength={140}
                  value={featureDraft}
                  onChange={(e) => setFeatureDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addFeature();
                    }
                  }}
                  placeholder="Type a core feature and press Enter..."
                  className="studio-input flex-1 rounded-xl px-3.5 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => addFeature()}
                  disabled={keyFeatures.length >= 6 || !featureDraft.trim()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--bg-elevated)] disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              {keyFeatures.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {keyFeatures.map((feat, idx) => (
                    <li
                      key={`${idx}-${feat}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs text-[var(--ink-primary)]"
                    >
                      <span>
                        <span className="mr-2 font-mono text-[var(--accent)]">
                          0{idx + 1}.
                        </span>
                        {feat}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFeature(idx)}
                        className="text-[var(--ink-muted)] hover:text-red-500"
                        aria-label={`Remove feature ${feat}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {QUICK_FEATURE_IDEAS.map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => addFeature(idea)}
                      className="rounded-full border border-dashed border-[var(--border-strong)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      + {idea}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Target Audience & Urgency */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wish-audience"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  Who Is This For? *
                </label>
                <input
                  id="wish-audience"
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g., Small café owners, students, freelancers"
                  className="studio-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="wish-urgency"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  How Much Is It Needed?
                </label>
                <select
                  id="wish-urgency"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as WishUrgency)}
                  className="studio-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {WISH_URGENCIES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Submitter Info */}
            <div className="grid gap-4 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wish-name"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  Your Name / Handle (Optional)
                </label>
                <input
                  id="wish-name"
                  type="text"
                  maxLength={80}
                  value={submitterName}
                  onChange={(e) => setSubmitterName(e.target.value)}
                  placeholder="Leave blank for Anonymous Dreamer"
                  className="studio-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="wish-email"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  Email for Updates (Always Private)
                </label>
                <input
                  id="wish-email"
                  type="email"
                  maxLength={160}
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Never displayed publicly"
                  className="studio-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[var(--border-hairline)] px-5 py-2.5 text-sm font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {submitting
                  ? "Submitting..."
                  : visibility === "public"
                    ? "Publish to Wishboard"
                    : "Send Private Wish"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
