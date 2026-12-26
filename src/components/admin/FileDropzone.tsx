"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Trash2, UploadCloud } from "lucide-react";

interface FileDropzoneProps {
  label: string;
  helperText: string;
  folder: "projects" | "certificates" | "profile";
  accept: "image" | "pdf" | "any";
  valueUrl: string | null;
  valueType?: "image" | "pdf" | null;
  onUploaded: (url: string, fileType: "image" | "pdf") => void;
  onClear?: () => void;
}

export function FileDropzone({
  label,
  helperText,
  folder,
  accept,
  valueUrl,
  valueType,
  onUploaded,
  onClear,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acceptAttr =
    accept === "image"
      ? "image/png,image/jpeg,image/webp,image/gif"
      : accept === "pdf"
        ? "application/pdf"
        : "image/png,image/jpeg,image/webp,image/gif,application/pdf";

  const uploadFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);
      formData.append("accept", accept);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed.");
        return;
      }
      onUploaded(data.url, data.fileType);
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setUploading(false);
    }
  };

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  const isPdf =
    valueType === "pdf" || Boolean(valueUrl && valueUrl.toLowerCase().endsWith(".pdf"));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
          {label}
        </span>
        {valueUrl && onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline dark:text-red-400"
          >
            <Trash2 className="h-3 w-3" />
            Remove
          </button>
        ) : null}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-4 transition ${
          dragging
            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
            : "border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 hover:border-[var(--accent)]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptAttr}
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {uploading ? (
          <div className="flex items-center justify-center gap-2 py-4 text-xs text-[var(--ink-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            <span>Verifying magic bytes &amp; uploading...</span>
          </div>
        ) : valueUrl ? (
          <div className="flex items-center gap-4">
            {isPdf ? (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <FileText className="h-6 w-6" />
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={valueUrl}
                alt={label}
                className="h-14 w-20 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-xs font-medium text-[var(--ink-primary)]">
                {valueUrl}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Click or drop a new file to replace ({helperText})
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-3 text-center">
            <UploadCloud className="h-6 w-6 text-[var(--accent)]" />
            <p className="mt-2 text-xs font-medium text-[var(--ink-primary)]">
              Drop file here or click to browse
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
              {helperText} · Max 4 MB
            </p>
          </div>
        )}
      </div>

      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
