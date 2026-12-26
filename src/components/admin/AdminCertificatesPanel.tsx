"use client";

import { useState } from "react";
import { Award, FileText, Pencil, Plus, Trash2, X } from "lucide-react";
import { FileDropzone } from "@/components/admin/FileDropzone";
import {
  CERTIFICATE_KINDS,
  type Certificate,
  type CertificateKind,
} from "@/types/portfolio";

interface AdminCertificatesPanelProps {
  certificates: Certificate[];
  onCertificatesChange: (certificates: Certificate[]) => void;
  onNotice: (msg: string) => void;
}

interface CertDraft {
  title: string;
  issuer: string;
  kind: CertificateKind;
  issueDate: string;
  expiryDate: string;
  credentialId: string;
  credentialUrl: string;
  fileUrl: string | null;
  fileType: "image" | "pdf" | null;
  skillsText: string;
  description: string;
  featured: boolean;
}

function emptyDraft(): CertDraft {
  return {
    title: "",
    issuer: "",
    kind: "Certificate",
    issueDate: new Date().toISOString().slice(0, 7),
    expiryDate: "",
    credentialId: "",
    credentialUrl: "",
    fileUrl: null,
    fileType: null,
    skillsText: "",
    description: "",
    featured: false,
  };
}

function certToDraft(c: Certificate): CertDraft {
  return {
    title: c.title,
    issuer: c.issuer,
    kind: c.kind,
    issueDate: c.issueDate,
    expiryDate: c.expiryDate || "",
    credentialId: c.credentialId || "",
    credentialUrl: c.credentialUrl || "",
    fileUrl: c.fileUrl,
    fileType: c.fileType,
    skillsText: c.skills.join(", "),
    description: c.description,
    featured: c.featured,
  };
}

export function AdminCertificatesPanel({
  certificates,
  onCertificatesChange,
  onNotice,
}: AdminCertificatesPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CertDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCreate = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setError(null);
  };

  const startEdit = (cert: Certificate) => {
    setEditingId(cert.id);
    setDraft(certToDraft(cert));
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload = {
      title: draft.title,
      issuer: draft.issuer,
      kind: draft.kind,
      issueDate: draft.issueDate,
      expiryDate: draft.expiryDate,
      credentialId: draft.credentialId,
      credentialUrl: draft.credentialUrl,
      fileUrl: draft.fileUrl,
      fileType: draft.fileType,
      skills: draft.skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      description: draft.description,
      featured: draft.featured,
    };

    try {
      const url = editingId
        ? `/api/certificates/${encodeURIComponent(editingId)}`
        : "/api/certificates";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save certificate.");
        return;
      }

      if (editingId) {
        onCertificatesChange(
          certificates.map((c) => (c.id === editingId ? data.certificate : c))
        );
        onNotice(`Updated credential “${data.certificate.title}”.`);
      } else {
        onCertificatesChange([data.certificate, ...certificates]);
        onNotice(`Uploaded credential “${data.certificate.title}”.`);
      }
      startCreate();
    } catch {
      setError("Network error while saving certificate.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cert: Certificate) => {
    if (!window.confirm(`Delete credential “${cert.title}”?`)) return;
    try {
      const res = await fetch(`/api/certificates/${encodeURIComponent(cert.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        onNotice(data.error || "Could not delete certificate.");
        return;
      }
      onCertificatesChange(certificates.filter((c) => c.id !== cert.id));
      if (editingId === cert.id) startCreate();
      onNotice(`Deleted credential “${cert.title}”.`);
    } catch {
      onNotice("Network error while deleting certificate.");
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="studio-card space-y-5 rounded-2xl p-6 lg:col-span-7"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
              {editingId ? "Edit Credential" : "Upload Certificate / Award"}
            </p>
            <h2 className="font-editorial text-2xl text-[var(--ink-primary)]">
              {editingId ? draft.title || "Editing Credential" : "Add to Credentials Vault"}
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
          label="Certificate Document (Image or PDF)"
          helperText="PNG, JPG, WebP, GIF, or PDF"
          folder="certificates"
          accept="any"
          valueUrl={draft.fileUrl}
          valueType={draft.fileType}
          onUploaded={(url, fileType) =>
            setDraft((d) => ({ ...d, fileUrl: url, fileType }))
          }
          onClear={() => setDraft((d) => ({ ...d, fileUrl: null, fileType: null }))}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Title *
            </label>
            <input
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder="e.g., AWS Solutions Architect"
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Issuing Organization *
            </label>
            <input
              type="text"
              required
              value={draft.issuer}
              onChange={(e) => setDraft((d) => ({ ...d, issuer: e.target.value }))}
              placeholder="e.g., Amazon Web Services, Coursera, University"
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Type
            </label>
            <select
              value={draft.kind}
              onChange={(e) =>
                setDraft((d) => ({ ...d, kind: e.target.value as CertificateKind }))
              }
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            >
              {CERTIFICATE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Issue Date *
            </label>
            <input
              type="text"
              required
              value={draft.issueDate}
              onChange={(e) => setDraft((d) => ({ ...d, issueDate: e.target.value }))}
              placeholder="2026-04 or Apr 2026"
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Expiry Date (Optional)
            </label>
            <input
              type="text"
              value={draft.expiryDate}
              onChange={(e) => setDraft((d) => ({ ...d, expiryDate: e.target.value }))}
              placeholder="2029-04"
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Credential ID
            </label>
            <input
              type="text"
              value={draft.credentialId}
              onChange={(e) => setDraft((d) => ({ ...d, credentialId: e.target.value }))}
              placeholder="e.g., CERT-2026-9910"
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
              Verification Link
            </label>
            <input
              type="url"
              value={draft.credentialUrl}
              onChange={(e) => setDraft((d) => ({ ...d, credentialUrl: e.target.value }))}
              placeholder="https://..."
              className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            Skills Validated (comma-separated)
          </label>
          <input
            type="text"
            value={draft.skillsText}
            onChange={(e) => setDraft((d) => ({ ...d, skillsText: e.target.value }))}
            placeholder="Cloud Architecture, Security, Kubernetes"
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-[var(--ink-muted)]">
            Summary / Notes
          </label>
          <textarea
            rows={3}
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            placeholder="What did this certification, degree, or award cover?"
            className="studio-input w-full rounded-xl px-3.5 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-2.5 text-sm">
          <input
            type="checkbox"
            checked={draft.featured}
            onChange={(e) => setDraft((d) => ({ ...d, featured: e.target.checked }))}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          <span>Pin as featured credential</span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {saving ? "Saving..." : editingId ? "Save Changes" : "Publish Credential"}
          </button>
        </div>
      </form>

      {/* Existing Credentials List */}
      <div className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
            Credentials Vault ({certificates.length})
          </h3>
          <button
            type="button"
            onClick={startCreate}
            className="font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            + New Credential
          </button>
        </div>

        {certificates.map((cert) => (
          <div
            key={cert.id}
            className={`studio-card flex items-start gap-3.5 rounded-2xl p-4 ${
              editingId === cert.id ? "ring-2 ring-[var(--accent)]" : ""
            }`}
          >
            {cert.fileUrl && cert.fileType !== "pdf" ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={cert.fileUrl}
                alt={cert.title}
                className="h-14 w-20 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover"
              />
            ) : (
              <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--accent)]">
                {cert.fileType === "pdf" ? (
                  <FileText className="h-6 w-6" />
                ) : (
                  <Award className="h-6 w-6" />
                )}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-editorial text-lg text-[var(--ink-primary)]">
                {cert.title}
              </p>
              <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                {cert.issuer} · {cert.kind} · {cert.issueDate}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => startEdit(cert)}
                className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                aria-label={`Edit ${cert.title}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cert)}
                className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] hover:border-red-400 hover:text-red-600"
                aria-label={`Delete ${cert.title}`}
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
