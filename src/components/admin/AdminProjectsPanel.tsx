"use client";

import { useState } from "react";
import { Pencil, Plus, Sparkles, Star, Trash2, X } from "lucide-react";
import { FileDropzone } from "@/components/admin/FileDropzone";
import {
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  type Project,
  type ProjectCategory,
  type ProjectStatus,
  type SystemWish,
} from "@/types/portfolio";

interface AdminProjectsPanelProps {
  projects: Project[];
  wishes: SystemWish[];
  onProjectsChange: (projects: Project[]) => void;
  onNotice: (msg: string) => void;
}

interface ProjectDraft {
  title: string;
  tagline: string;
  description: string;
  category: ProjectCategory;
  year: string;
  status: ProjectStatus;
  featured: boolean;
  coverUrl: string | null;
  galleryUrls: string[];
  techStackText: string;
  highlightsText: string;
  liveUrl: string;
  repoUrl: string;
  fulfilledWishId: string;
  sortOrder: number;
}

function emptyDraft(): ProjectDraft {
  return {
    title: "",
    tagline: "",
    description: "",
    category: "Web App",
    year: String(new Date().getFullYear()),
    status: "Live",
    featured: false,
    coverUrl: null,
    galleryUrls: [],
    techStackText: "",
    highlightsText: "",
    liveUrl: "",
    repoUrl: "",
    fulfilledWishId: "",
    sortOrder: 10,
  };
}

function projectToDraft(p: Project): ProjectDraft {
  return {
    title: p.title,
    tagline: p.tagline,
    description: p.description,
    category: p.category,
    year: p.year,
    status: p.status,
    featured: p.featured,
    coverUrl: p.coverUrl,
    galleryUrls: p.galleryUrls,
    techStackText: p.techStack.join(", "),
    highlightsText: p.highlights.join("\n"),
    liveUrl: p.liveUrl || "",
    repoUrl: p.repoUrl || "",
    fulfilledWishId: p.fulfilledWishId || "",
    sortOrder: p.sortOrder,
  };
}

export function AdminProjectsPanel({
  projects,
  wishes,
  onProjectsChange,
  onNotice,
}: AdminProjectsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCreate = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setError(null);
  };

  const startEdit = (proj: Project) => {
    setEditingId(proj.id);
    setDraft(projectToDraft(proj));
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload = {
      title: draft.title,
      tagline: draft.tagline,
      description: draft.description,
      category: draft.category,
      year: draft.year,
      status: draft.status,
      featured: draft.featured,
      coverUrl: draft.coverUrl,
      galleryUrls: draft.galleryUrls,
      techStack: draft.techStackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      highlights: draft.highlightsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      liveUrl: draft.liveUrl,
      repoUrl: draft.repoUrl,
      fulfilledWishId: draft.fulfilledWishId || null,
      sortOrder: Number(draft.sortOrder) || 100,
    };

    try {
      const url = editingId ? `/api/projects/${encodeURIComponent(editingId)}` : "/api/projects";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save project.");
        return;
      }

      if (editingId) {
        onProjectsChange(projects.map((p) => (p.id === editingId ? data.project : p)));
        onNotice(`Updated project “${data.project.title}”.`);
      } else {
        onProjectsChange([data.project, ...projects]);
        onNotice(`Uploaded new project “${data.project.title}”.`);
      }
      startCreate();
    } catch {
      setError("Network error while saving project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (proj: Project) => {
    if (!window.confirm(`Delete project “${proj.title}”? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(proj.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        onNotice(data.error || "Could not delete project.");
        return;
      }
      onProjectsChange(projects.filter((p) => p.id !== proj.id));
      if (editingId === proj.id) startCreate();
      onNotice(`Deleted project “${proj.title}”.`);
    } catch {
      onNotice("Network error while deleting project.");
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Editor Form */}
      <form
        onSubmit={handleSave}
        className="studio-card space-y-5 rounded-2xl p-6 lg:col-span-7"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
              {editingId ? "Edit Project" : "Upload New Project"}
            </p>
            <h2 className="font-editorial text-2xl text-[var(--ink-primary)]">
              {editingId ? draft.title || "Editing Project" : "Add to Portfolio Archive"}
            </h2>
          </div>
          {editingId ? (
            <button
              type="button"
              onClick={startCreate}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-3.5 w-3.5" />
              New
            </button>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        ) : null}

        <FileDropzone
          label="Cover Image"
          helperText="PNG, JPG, WebP or GIF"
          folder="projects"
          accept="image"
          valueUrl={draft.coverUrl}
          valueType="image"
          onUploaded={(url) => setDraft((d) => ({ ...d, coverUrl: url }))}
          onClear={() => setDraft((d) => ({ ...d, coverUrl: null }))}
        />

        {/* Extra Gallery Screenshots */}
        <div className="space-y-2">
          <FileDropzone
            label="Add Gallery Screenshot (Optional)"
            helperText="Upload additional preview images"
            folder="projects"
            accept="image"
            valueUrl={null}
            onUploaded={(url) =>
              setDraft((d) => ({
                ...d,
                galleryUrls: d.galleryUrls.includes(url)
                  ? d.galleryUrls
                  : [...d.galleryUrls, url].slice(0, 8),
              }))
            }
          />
          {draft.galleryUrls.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {draft.galleryUrls.map((url) => (
                <div
                  key={url}
                  className="group relative h-14 w-20 overflow-hidden rounded-lg border border-[var(--border-hairline)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="Gallery" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        galleryUrls: d.galleryUrls.filter((u) => u !== url),
                      }))
                    }
                    className="absolute top-1 right-1 rounded-full bg-black/70 p-0.5 text-white opacity-90 hover:bg-red-600"
                    aria-label="Remove screenshot"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder="e.g., Atlas Field Ops"
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Category
            </label>
            <select
              value={draft.category}
              onChange={(e) =>
                setDraft((d) => ({ ...d, category: e.target.value as ProjectCategory }))
              }
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            >
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            One-Line Tagline *
          </label>
          <input
            type="text"
            required
            value={draft.tagline}
            onChange={(e) => setDraft((d) => ({ ...d, tagline: e.target.value }))}
            placeholder="Concise summary shown on the gallery card"
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            Full Case Study / Description *
          </label>
          <textarea
            required
            rows={4}
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            placeholder="Explain the architecture, problem solved, and impact..."
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Year *
            </label>
            <input
              type="text"
              required
              pattern="\d{4}"
              value={draft.year}
              onChange={(e) => setDraft((d) => ({ ...d, year: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Status
            </label>
            <select
              value={draft.status}
              onChange={(e) =>
                setDraft((d) => ({ ...d, status: e.target.value as ProjectStatus }))
              }
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Sort Priority
            </label>
            <input
              type="number"
              min={0}
              max={9999}
              value={draft.sortOrder}
              onChange={(e) =>
                setDraft((d) => ({ ...d, sortOrder: Number(e.target.value) || 0 }))
              }
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            Tech Stack (comma-separated)
          </label>
          <input
            type="text"
            value={draft.techStackText}
            onChange={(e) => setDraft((d) => ({ ...d, techStackText: e.target.value }))}
            placeholder="Next.js, TypeScript, React Native, PostgreSQL"
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            Key Outcomes / Highlights (one per line)
          </label>
          <textarea
            rows={3}
            value={draft.highlightsText}
            onChange={(e) => setDraft((d) => ({ ...d, highlightsText: e.target.value }))}
            placeholder="Reduced manual workflow time by 80%&#10;Served 10k+ active users"
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Live Demo URL
            </label>
            <input
              type="url"
              value={draft.liveUrl}
              onChange={(e) => setDraft((d) => ({ ...d, liveUrl: e.target.value }))}
              placeholder="https://..."
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Repository URL
            </label>
            <input
              type="url"
              value={draft.repoUrl}
              onChange={(e) => setDraft((d) => ({ ...d, repoUrl: e.target.value }))}
              placeholder="https://github.com/..."
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Fulfilled Community Wish (Optional)
            </label>
            <select
              value={draft.fulfilledWishId}
              onChange={(e) => setDraft((d) => ({ ...d, fulfilledWishId: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            >
              <option value="">— None —</option>
              {wishes.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.ticketCode}: {w.title}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 self-end rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-2.5 text-sm">
            <input
              type="checkbox"
              checked={draft.featured}
              onChange={(e) => setDraft((d) => ({ ...d, featured: e.target.checked }))}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span>Feature prominently at top of gallery</span>
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {saving ? "Saving..." : editingId ? "Save Changes" : "Publish Project"}
          </button>
        </div>
      </form>

      {/* Existing Projects List */}
      <div className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
            Published Projects ({projects.length})
          </h3>
          <button
            type="button"
            onClick={startCreate}
            className="font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            + New Project
          </button>
        </div>

        {projects.map((proj) => (
          <div
            key={proj.id}
            className={`studio-card flex items-start gap-3.5 rounded-2xl p-4 ${
              editingId === proj.id ? "ring-2 ring-[var(--accent)]" : ""
            }`}
          >
            {proj.coverUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={proj.coverUrl}
                alt={proj.title}
                className="h-14 w-20 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover"
              />
            ) : (
              <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] font-mono text-[10px] text-[var(--ink-muted)]">
                No img
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {proj.featured ? (
                  <Star className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]" />
                ) : null}
                <p className="truncate font-editorial text-lg text-[var(--ink-primary)]">
                  {proj.title}
                </p>
              </div>
              <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                {proj.category} · {proj.year} · {proj.status}
              </p>
              {proj.fulfilledWishId ? (
                <p className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-[var(--sage)]">
                  <Sparkles className="h-3 w-3" /> Linked to community wish
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => startEdit(proj)}
                className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                aria-label={`Edit ${proj.title}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(proj)}
                className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] hover:border-red-400 hover:text-red-600"
                aria-label={`Delete ${proj.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
