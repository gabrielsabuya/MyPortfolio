"use client";

import { useMemo, useState } from "react";
import {
  ArrowUp,
  CheckCircle2,
  Globe,
  Lock,
  Mail,
  Save,
  Trash2,
} from "lucide-react";
import {
  WISH_STATUSES,
  type Project,
  type SystemWish,
  type WishStatus,
  type WishVisibility,
} from "@/types/portfolio";

interface AdminWishesPanelProps {
  wishes: SystemWish[];
  projects: Project[];
  onWishesChange: (wishes: SystemWish[]) => void;
  onNotice: (msg: string) => void;
}

export function AdminWishesPanel({
  wishes,
  projects,
  onWishesChange,
  onNotice,
}: AdminWishesPanelProps) {
  const [filter, setFilter] = useState<"all" | "public" | "private">("all");
  const [selectedId, setSelectedId] = useState<string | null>(wishes[0]?.id ?? null);
  const [saving, setSaving] = useState(false);

  // Local editable fields for the currently selected wish
  const selectedWish = useMemo(
    () => wishes.find((w) => w.id === selectedId) ?? wishes[0] ?? null,
    [wishes, selectedId]
  );

  const [draftStatus, setDraftStatus] = useState<WishStatus>(
    selectedWish?.status ?? "Submitted"
  );
  const [draftVisibility, setDraftVisibility] = useState<WishVisibility>(
    selectedWish?.visibility ?? "public"
  );
  const [draftOwnerNote, setDraftOwnerNote] = useState<string>(
    selectedWish?.ownerNote ?? ""
  );
  const [draftBuiltProjectId, setDraftBuiltProjectId] = useState<string>(
    selectedWish?.builtProjectId ?? ""
  );
  const [draftBuiltUrl, setDraftBuiltUrl] = useState<string>(
    selectedWish?.builtUrl ?? ""
  );

  const selectWish = (w: SystemWish) => {
    setSelectedId(w.id);
    setDraftStatus(w.status);
    setDraftVisibility(w.visibility);
    setDraftOwnerNote(w.ownerNote || "");
    setDraftBuiltProjectId(w.builtProjectId || "");
    setDraftBuiltUrl(w.builtUrl || "");
  };

  const visibleWishes = useMemo(() => {
    if (filter === "all") return wishes;
    return wishes.filter((w) => w.visibility === filter);
  }, [wishes, filter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWish) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/wishes/${encodeURIComponent(selectedWish.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: draftStatus,
          visibility: draftVisibility,
          ownerNote: draftOwnerNote,
          builtProjectId: draftBuiltProjectId || null,
          builtUrl: draftBuiltUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotice(data.error || "Failed to update wish.");
        return;
      }
      onWishesChange(
        wishes.map((w) => (w.id === selectedWish.id ? data.wish : w))
      );
      onNotice(`Updated ${selectedWish.ticketCode} (${data.wish.status}).`);
    } catch {
      onNotice("Network error while updating wish.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (wish: SystemWish) => {
    if (!window.confirm(`Delete wish ${wish.ticketCode} (“${wish.title}”)?`)) return;
    try {
      const res = await fetch(`/api/wishes/${encodeURIComponent(wish.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        onNotice("Failed to delete wish.");
        return;
      }
      const next = wishes.filter((w) => w.id !== wish.id);
      onWishesChange(next);
      if (next[0]) {
        selectWish(next[0]);
      } else {
        setSelectedId(null);
      }
      onNotice(`Deleted ${wish.ticketCode}.`);
    } catch {
      onNotice("Network error while deleting wish.");
    }
  };

  const privateCount = wishes.filter((w) => w.visibility === "private").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: `All Wishes (${wishes.length})` },
              {
                id: "public",
                label: `Public Board (${wishes.length - privateCount})`,
              },
              { id: "private", label: `Private Inbox (${privateCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                filter === tab.id
                  ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {wishes.length === 0 ? (
        <div className="studio-card rounded-2xl p-12 text-center text-sm text-[var(--ink-secondary)]">
          No visitor wishes submitted yet.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Wish List */}
          <div className="space-y-3 lg:col-span-5">
            {visibleWishes.map((w) => {
              const active = selectedWish?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => selectWish(w)}
                  className={`studio-card block w-full rounded-2xl p-4 text-left transition ${
                    active ? "ring-2 ring-[var(--accent)]" : "hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="flex items-center gap-1.5 text-[var(--ink-muted)]">
                      {w.visibility === "private" ? (
                        <Lock className="h-3 w-3 text-[var(--accent)]" />
                      ) : (
                        <Globe className="h-3 w-3 text-[var(--sage)]" />
                      )}
                      {w.ticketCode} · {w.status}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[var(--ink-secondary)]">
                      <ArrowUp className="h-3 w-3" />
                      {w.upvotes}
                    </span>
                  </div>
                  <p className="mt-1.5 font-editorial text-lg leading-snug text-[var(--ink-primary)]">
                    {w.title}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                    {w.platform} · by {w.submitterName}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Triage Panel */}
          {selectedWish ? (
            <form
              onSubmit={handleSave}
              className="studio-card space-y-5 rounded-2xl p-6 lg:col-span-7"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="font-semibold text-[var(--accent)]">
                      {selectedWish.ticketCode}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
                      {selectedWish.visibility === "private"
                        ? "Private Pitch (Owner Only)"
                        : "Public Wishboard"}
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      {selectedWish.upvotes} upvotes
                    </span>
                  </div>
                  <h2 className="mt-2 font-editorial text-2xl text-[var(--ink-primary)]">
                    {selectedWish.title}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Proposed by <strong>{selectedWish.submitterName}</strong> ·{" "}
                    {selectedWish.platform} · {selectedWish.category} · {selectedWish.urgency}
                  </p>
                  {selectedWish.contactEmail ? (
                    <a
                      href={`mailto:${selectedWish.contactEmail}?subject=${encodeURIComponent(
                        `Regarding your system wish ${selectedWish.ticketCode}: ${selectedWish.title}`
                      )}`}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs text-[var(--accent)] hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Private Reply: {selectedWish.contactEmail}
                    </a>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(selectedWish)}
                  className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] hover:border-red-400 hover:text-red-600"
                  title="Delete wish"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl bg-[var(--bg-subtle)] p-4 space-y-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Problem &amp; Dream Outcome
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-[var(--ink-primary)]">
                    {selectedWish.problemStatement}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Requested Features
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {selectedWish.keyFeatures.map((f, i) => (
                      <li
                        key={`${i}-${f}`}
                        className="flex items-start gap-2 text-xs text-[var(--ink-primary)]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-xs text-[var(--ink-secondary)]">
                  <strong>Target Audience:</strong> {selectedWish.targetAudience}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
                    Build Status
                  </label>
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as WishStatus)}
                    className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
                  >
                    {WISH_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
                    Visibility
                  </label>
                  <select
                    value={draftVisibility}
                    onChange={(e) =>
                      setDraftVisibility(e.target.value as WishVisibility)
                    }
                    className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
                  >
                    <option value="public">Public on Wishboard</option>
                    <option value="private">Private (Owner Only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
                  Creator Studio Note (shown on public Wishboard if public)
                </label>
                <textarea
                  rows={3}
                  value={draftOwnerNote}
                  onChange={(e) => setDraftOwnerNote(e.target.value)}
                  placeholder="Share progress updates, design notes, or launch news..."
                  className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
                    Link to Built Project
                  </label>
                  <select
                    value={draftBuiltProjectId}
                    onChange={(e) => setDraftBuiltProjectId(e.target.value)}
                    className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
                  >
                    <option value="">— Not linked yet —</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
                    Built App Live URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={draftBuiltUrl}
                    onChange={(e) => setDraftBuiltUrl(e.target.value)}
                    placeholder="https://..."
                    className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Update Wish"}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}
