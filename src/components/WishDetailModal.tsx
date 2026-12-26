"use client";

import { useEffect } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  MessageSquareText,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { Project, PublicSystemWish } from "@/types/portfolio";

interface WishDetailModalProps {
  wish: PublicSystemWish | null;
  builtProject?: Project | null;
  onClose: () => void;
  onToggleUpvote: (wishId: string) => void;
  onOpenProject?: (project: Project) => void;
}

export function WishDetailModal({
  wish,
  builtProject,
  onClose,
  onToggleUpvote,
  onOpenProject,
}: WishDetailModalProps) {
  useEffect(() => {
    if (!wish) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [wish, onClose]);

  if (!wish) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-detail-title"
      onClick={onClose}
    >
      <div
        className="animate-editorial-in relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--accent)]">{wish.ticketCode}</span>
            <span>·</span>
            <span>{wish.platform}</span>
            <span>·</span>
            <span>{wish.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)]"
            aria-label="Close wish details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] px-3 py-1 font-mono text-xs font-medium text-[var(--ink-primary)]">
                Status: {wish.status}
              </span>
              <h2
                id="wish-detail-title"
                className="mt-3 font-editorial text-3xl font-medium leading-tight text-[var(--ink-primary)]"
              >
                {wish.title}
              </h2>
              <p className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
                Proposed by {wish.submitterName} · {wish.urgency}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onToggleUpvote(wish.id)}
              className={`flex shrink-0 flex-col items-center rounded-xl border px-4 py-2.5 transition ${
                wish.hasUpvoted
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent)]"
              }`}
            >
              <ArrowUp className="h-4 w-4" />
              <span className="mt-0.5 font-mono text-sm font-bold">{wish.upvotes}</span>
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
              Problem &amp; Dream Outcome
            </h3>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink-secondary)]">
              {wish.problemStatement}
            </p>
          </div>

          <div className="rounded-xl bg-[var(--bg-subtle)] p-5">
            <h3 className="mb-3 font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
              Requested Core Features
            </h3>
            <ul className="space-y-2">
              {wish.keyFeatures.map((feat, i) => (
                <li
                  key={`${i}-${feat.slice(0, 16)}`}
                  className="flex items-start gap-2.5 text-sm text-[var(--ink-primary)]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-secondary)]">
              <Users className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span>
                <strong className="text-[var(--ink-primary)]">Target Audience:</strong>{" "}
                {wish.targetAudience}
              </span>
            </div>
          </div>

          {wish.ownerNote ? (
            <div className="rounded-xl border border-[var(--sage)]/30 bg-[var(--sage-soft)] p-4">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--sage)]">
                <MessageSquareText className="h-3.5 w-3.5" />
                Creator Studio Update
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                {wish.ownerNote}
              </p>
            </div>
          ) : null}

          {builtProject || wish.builtUrl ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--ink-primary)]">
                <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                <span>This wish was built and shipped!</span>
              </div>
              <div className="flex gap-2">
                {builtProject && onOpenProject ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProject(builtProject);
                    }}
                    className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    Inspect Case Study
                  </button>
                ) : null}
                {wish.builtUrl ? (
                  <a
                    href={wish.builtUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-white"
                  >
                    Open Live App
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
