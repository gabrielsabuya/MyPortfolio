"use client";

import { useEffect, useState } from "react";
import { Award, Check, Copy, ExternalLink, FileText, X } from "lucide-react";
import type { Certificate } from "@/types/portfolio";

interface CertificateModalProps {
  certificate: Certificate | null;
  onClose: () => void;
}

export function CertificateModal({ certificate, onClose }: CertificateModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!certificate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [certificate, onClose]);

  if (!certificate) return null;

  const handleCopyId = async () => {
    if (!certificate.credentialId) return;
    try {
      await navigator.clipboard.writeText(certificate.credentialId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-editorial-in relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
            <Award className="h-4 w-4 text-[var(--accent)]" />
            <span>{certificate.kind}</span>
            <span>·</span>
            <span>Issued {certificate.issueDate}</span>
            {certificate.expiryDate ? <span>· Valid thru {certificate.expiryDate}</span> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)]"
            aria-label="Close credential viewer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {certificate.fileUrl ? (
            <div className="mb-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
              {certificate.fileType === "pdf" ? (
                <div className="flex flex-col">
                  <iframe
                    src={certificate.fileUrl}
                    title={certificate.title}
                    className="h-[440px] w-full bg-white"
                  />
                  <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Uploaded PDF Document
                    </span>
                    <a
                      href={certificate.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                    >
                      Open full PDF
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={certificate.fileUrl}
                  alt={certificate.title}
                  className="max-h-[460px] w-full object-contain bg-[var(--bg-subtle)]"
                />
              )}
            </div>
          ) : null}

          <h2
            id="cert-modal-title"
            className="font-editorial text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl"
          >
            {certificate.title}
          </h2>
          <p className="mt-1 text-base font-medium text-[var(--ink-secondary)]">
            {certificate.issuer}
          </p>

          {certificate.description ? (
            <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {certificate.description}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border-hairline)] pt-5">
            {certificate.credentialId ? (
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] transition hover:border-[var(--border-strong)]"
              >
                <span>ID: {certificate.credentialId}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--sage)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                )}
              </button>
            ) : null}

            {certificate.credentialUrl ? (
              <a
                href={certificate.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
              >
                Verify Credential
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>

          {certificate.skills.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {certificate.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--ink-secondary)]"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
