"use client";

import React from "react";
import type { KitFile } from "@/lib/kit-export-v3";

/** Spring's "Explore" dialog: file list on the left, contents on the right. */
export function ExploreModal({
  stem,
  files,
  onClose,
}: {
  stem: string;
  files: KitFile[];
  onClose: () => void;
}) {
  const [selected, setSelected] = React.useState(files[0]?.path ?? "");
  const current = files.find((f) => f.path === selected) ?? files[0];

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="panel flex h-[80vh] w-full max-w-5xl flex-col overflow-hidden bg-sbx-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-sbx-border px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold">{stem}</span>
            <span className="text-xs text-sbx-muted">{files.length} files</span>
          </div>
          <button className="btn-ghost btn-sm" onClick={onClose}>
            Close ✕
          </button>
        </header>
        <div className="flex min-h-0 flex-1">
          <ul className="w-64 shrink-0 overflow-auto border-r border-sbx-border py-2 text-sm">
            {files.map((f) => (
              <li key={f.path}>
                <button
                  className={`block w-full truncate px-4 py-1.5 text-left font-mono text-xs transition ${
                    f.path === selected
                      ? "bg-sbx-accent/10 text-sbx-accent2"
                      : "text-sbx-muted hover:text-sbx-text"
                  }`}
                  title={f.path}
                  onClick={() => setSelected(f.path)}
                >
                  {stem}/{f.path}
                </button>
              </li>
            ))}
          </ul>
          <pre className="min-h-0 flex-1 overflow-auto px-4 py-3 text-xs leading-relaxed text-sbx-text/95">
            <code>{current?.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
