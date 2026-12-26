"use client";

import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { FileDropzone } from "@/components/admin/FileDropzone";
import type { ExperienceItem, Profile, SkillGroup } from "@/types/portfolio";

interface AdminProfilePanelProps {
  profile: Profile;
  onProfileChange: (profile: Profile) => void;
  onNotice: (msg: string) => void;
}

export function AdminProfilePanel({
  profile,
  onProfileChange,
  onNotice,
}: AdminProfilePanelProps) {
  const [draft, setDraft] = useState<Profile>(profile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addSkillGroup = () => {
    const next: SkillGroup = {
      id: `sk-${Date.now()}`,
      category: "New Discipline",
      items: ["Skill 1", "Skill 2"],
    };
    setDraft((d) => ({ ...d, skills: [...d.skills, next] }));
  };

  const updateSkillGroup = (idx: number, patch: Partial<SkillGroup>) => {
    setDraft((d) => ({
      ...d,
      skills: d.skills.map((g, i) => (i === idx ? { ...g, ...patch } : g)),
    }));
  };

  const removeSkillGroup = (idx: number) => {
    setDraft((d) => ({ ...d, skills: d.skills.filter((_, i) => i !== idx) }));
  };

  const addExperience = () => {
    const next: ExperienceItem = {
      id: `exp-${Date.now()}`,
      role: "Role / Milestone",
      organization: "Organization",
      period: "2026 — Present",
      summary: "",
      type: "work",
    };
    setDraft((d) => ({ ...d, experiences: [next, ...d.experiences] }));
  };

  const updateExperience = (idx: number, patch: Partial<ExperienceItem>) => {
    setDraft((d) => ({
      ...d,
      experiences: d.experiences.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const removeExperience = (idx: number) => {
    setDraft((d) => ({
      ...d,
      experiences: d.experiences.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const cleanedSkills = draft.skills
        .map((g) => ({
          ...g,
          category: g.category.trim(),
          items: g.items.map((s) => s.trim()).filter(Boolean),
        }))
        .filter((g) => g.category.length > 0);

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: draft.displayName,
          monogram: draft.monogram,
          role: draft.role,
          headline: draft.headline,
          bio: draft.bio,
          location: draft.location,
          availability: draft.availability,
          avatarUrl: draft.avatarUrl,
          resumeUrl: draft.resumeUrl,
          email: draft.email,
          githubUrl: draft.githubUrl,
          linkedinUrl: draft.linkedinUrl,
          xUrl: draft.xUrl,
          websiteUrl: draft.websiteUrl,
          skills: cleanedSkills,
          experiences: draft.experiences,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save profile.");
        return;
      }
      onProfileChange(data.profile);
      setDraft(data.profile);
      onNotice("Profile, skills, and resume updated.");
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {error ? (
        <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {/* Identity & Uploads */}
      <div className="studio-card space-y-5 rounded-2xl p-6">
        <div className="border-b border-[var(--border-hairline)] pb-4">
          <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
            Identity &amp; Media
          </p>
          <h2 className="font-editorial text-2xl text-[var(--ink-primary)]">
            Profile, Portrait &amp; Resume PDF
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <FileDropzone
            label="Profile Portrait / Avatar"
            helperText="PNG, JPG, WebP or GIF"
            folder="profile"
            accept="image"
            valueUrl={draft.avatarUrl}
            valueType="image"
            onUploaded={(url) => setDraft((d) => ({ ...d, avatarUrl: url }))}
            onClear={() => setDraft((d) => ({ ...d, avatarUrl: null }))}
          />
          <FileDropzone
            label="Resume / CV Document (PDF)"
            helperText="PDF document"
            folder="profile"
            accept="pdf"
            valueUrl={draft.resumeUrl}
            valueType="pdf"
            onUploaded={(url) => setDraft((d) => ({ ...d, resumeUrl: url }))}
            onClear={() => setDraft((d) => ({ ...d, resumeUrl: null }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Display Name *
            </label>
            <input
              type="text"
              required
              value={draft.displayName}
              onChange={(e) => setDraft((d) => ({ ...d, displayName: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Monogram (1-4 chars) *
            </label>
            <input
              type="text"
              required
              maxLength={4}
              value={draft.monogram}
              onChange={(e) => setDraft((d) => ({ ...d, monogram: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm uppercase"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Role / Title *
            </label>
            <input
              type="text"
              required
              value={draft.role}
              onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Location
            </label>
            <input
              type="text"
              value={draft.location}
              onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Availability Badge
            </label>
            <input
              type="text"
              value={draft.availability}
              onChange={(e) => setDraft((d) => ({ ...d, availability: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            Editorial Hero Headline *
          </label>
          <input
            type="text"
            required
            value={draft.headline}
            onChange={(e) => setDraft((d) => ({ ...d, headline: e.target.value }))}
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            Bio *
          </label>
          <textarea
            required
            rows={3}
            value={draft.bio}
            onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Contact Email
            </label>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              GitHub URL
            </label>
            <input
              type="url"
              value={draft.githubUrl}
              onChange={(e) => setDraft((d) => ({ ...d, githubUrl: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={draft.linkedinUrl}
              onChange={(e) => setDraft((d) => ({ ...d, linkedinUrl: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              X / Twitter URL
            </label>
            <input
              type="url"
              value={draft.xUrl}
              onChange={(e) => setDraft((d) => ({ ...d, xUrl: e.target.value }))}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Skills Matrix Editor */}
      <div className="studio-card space-y-4 rounded-2xl p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
              Capabilities
            </p>
            <h3 className="font-editorial text-2xl text-[var(--ink-primary)]">
              Skill Groups
            </h3>
          </div>
          <button
            type="button"
            onClick={addSkillGroup}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Group
          </button>
        </div>

        <div className="space-y-3">
          {draft.skills.map((group, idx) => (
            <div
              key={group.id}
              className="grid gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                  Category
                </label>
                <input
                  type="text"
                  value={group.category}
                  onChange={(e) => updateSkillGroup(idx, { category: e.target.value })}
                  className="studio-input w-full rounded-lg px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-7">
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={group.items.join(", ")}
                  onChange={(e) =>
                    updateSkillGroup(idx, {
                      items: e.target.value.split(",").map((s) => s.trim()),
                    })
                  }
                  className="studio-input w-full rounded-lg px-3 py-1.5 text-sm"
                />
              </div>
              <div className="flex items-end justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => removeSkillGroup(idx)}
                  className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-muted)] hover:border-red-400 hover:text-red-600"
                  aria-label="Remove skill group"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Experience & Milestones Editor */}
      <div className="studio-card space-y-4 rounded-2xl p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
              Timeline
            </p>
            <h3 className="font-editorial text-2xl text-[var(--ink-primary)]">
              Experience, Education &amp; Milestones
            </h3>
          </div>
          <button
            type="button"
            onClick={addExperience}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Entry
          </button>
        </div>

        <div className="space-y-3">
          {draft.experiences.map((exp, idx) => (
            <div
              key={exp.id}
              className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-4"
            >
              <div className="grid gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={exp.role}
                  onChange={(e) => updateExperience(idx, { role: e.target.value })}
                  placeholder="Role / Title"
                  className="studio-input rounded-lg px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={exp.organization}
                  onChange={(e) =>
                    updateExperience(idx, { organization: e.target.value })
                  }
                  placeholder="Organization"
                  className="studio-input rounded-lg px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={exp.period}
                  onChange={(e) => updateExperience(idx, { period: e.target.value })}
                  placeholder="2024 — Present"
                  className="studio-input rounded-lg px-3 py-1.5 text-sm"
                />
                <div className="flex gap-2">
                  <select
                    value={exp.type}
                    onChange={(e) =>
                      updateExperience(idx, {
                        type: e.target.value as ExperienceItem["type"],
                      })
                    }
                    className="studio-input flex-1 rounded-lg px-3 py-1.5 text-sm"
                  >
                    <option value="work">Work</option>
                    <option value="education">Education</option>
                    <option value="milestone">Milestone</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeExperience(idx)}
                    className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-muted)] hover:border-red-400 hover:text-red-600"
                    aria-label="Remove timeline entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <textarea
                rows={2}
                value={exp.summary}
                onChange={(e) => updateExperience(idx, { summary: e.target.value })}
                placeholder="Brief summary of responsibilities or achievements"
                className="studio-input w-full rounded-lg px-3 py-1.5 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Profile & Resume"}
        </button>
      </div>
    </form>
  );
}
