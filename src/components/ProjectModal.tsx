"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Sparkles,
  X,
} from "lucide-react";
import type { Project, PublicSystemWish } from "@/types/portfolio";

interface ProjectModalProps {
  project: Project | null;
  linkedWish?: PublicSystemWish | null;
  onClose: () => void;
}

export function ProjectModal({ project, linkedWish, onClose }: ProjectModalProps) {
  const [pickedImage, setPickedImage] = useState<{
    projectId: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const images = Array.from(
    new Set([project.coverUrl, ...project.galleryUrls].filter((u): u is string => Boolean(u)))
  );
  const displayed =
    pickedImage && pickedImage.projectId === project.id
      ? pickedImage.url
      : images[0] || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-editorial-in relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top editorial bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-[var(--ink-muted)]">
            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--ink-primary)]">
              {project.category}
            </span>
            <span>{project.year}</span>
            <span>·</span>
            <span className="text-[var(--sage)]">{project.status}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border-hairline)] p-2 text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Close project details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Media preview & gallery */}
          {displayed ? (
            <div className="mb-7 space-y-3">
              <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayed}
                  alt={project.title}
                  className="max-h-[420px] w-full object-cover"
                />
              </div>
              {images.length > 1 ? (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={imgUrl}
                      type="button"
                      onClick={() =>
                        setPickedImage({ projectId: project.id, url: imgUrl })
                      }
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                        displayed === imgUrl
                          ? "border-[var(--accent)]"
                          : "border-[var(--border-hairline)] opacity-75 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={`${project.title} view ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <h2
                id="project-modal-title"
                className="font-editorial text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl"
              >
                {project.title}
              </h2>
              <p className="mt-2 text-lg text-[var(--ink-secondary)]">{project.tagline}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {project.liveUrl ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Live Demo
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : null}
              {project.repoUrl ? (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
                >
                  <Code2 className="h-4 w-4" />
                  Source
                </a>
              ) : null}
            </div>
          </div>

          {linkedWish ? (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">
                  Community Wish Fulfilled · {linkedWish.ticketCode}
                </p>
                <p className="mt-0.5 text-sm font-medium text-[var(--ink-primary)]">
                  Born from “{linkedWish.title}” requested by {linkedWish.submitterName}
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-7 grid gap-8 border-t border-[var(--border-hairline)] pt-7 md:grid-cols-3">
            <div className="space-y-4 md:col-span-2">
              <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                System Overview
              </h3>
              <p className="whitespace-pre-line text-base leading-relaxed text-[var(--ink-secondary)]">
                {project.description}
              </p>

              {project.highlights.length > 0 ? (
                <div className="pt-3">
                  <h4 className="mb-3 font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                    Key Engineering &amp; Product Outcomes
                  </h4>
                  <ul className="space-y-2.5">
                    {project.highlights.map((item, i) => (
                      <li
                        key={`${i}-${item.slice(0, 16)}`}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-primary)]"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sage)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="space-y-4 rounded-xl bg-[var(--bg-subtle)] p-5">
              <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                Tech Stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink-primary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
