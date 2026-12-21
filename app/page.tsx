"use client";

import React from "react";
import JSZip from "jszip";
import { Initializr } from "@/components/Initializr";
import { CapabilityPicker } from "@/components/CapabilityPicker";
import { ExploreModal } from "@/components/ExploreModal";
import { emptyConfig, validateConfig, type KitConfig } from "@/lib/schema-v3";
import { buildKitFiles } from "@/lib/kit-export-v3";
import { encodeConfig, decodeConfig } from "@/lib/share";
import { presets } from "@/lib/presets";

export default function Home() {
  const [config, setConfig] = React.useState<KitConfig>(() => emptyConfig("mixin"));
  const [exploring, setExploring] = React.useState(false);
  const [shared, setShared] = React.useState(false);

  // Hydrate from a share link (#<encoded>) on first load.
  React.useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      const decoded = decodeConfig(hash);
      if (decoded) setConfig(decoded);
    }
  }, []);

  const issues = React.useMemo(() => validateConfig(config), [config]);
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  const files = React.useMemo(() => buildKitFiles(config), [config]);
  const stem = config.stem || "my-kit";

  async function generate() {
    const zip = new JSZip();
    for (const f of files) zip.file(`${stem}/${f.path}`, f.content);
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stem}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function share() {
    const link = `${window.location.origin}${window.location.pathname}#${encodeConfig(config)}`;
    window.history.replaceState(null, "", `#${encodeConfig(config)}`);
    try {
      await navigator.clipboard.writeText(link);
      setShared(true);
      setTimeout(() => setShared(false), 1500);
    } catch {
      /* clipboard may be blocked; hash is still updated for manual copy */
    }
  }

  // Keyboard shortcuts, Spring-style: ⌘/Ctrl+↵ generate, ⌘/Ctrl+Space explore.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        void generate();
      } else if (e.code === "Space") {
        e.preventDefault();
        setExploring(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, stem]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 pb-28 lg:px-8">
      <Header onPreset={(id) => {
        const p = presets.find((x) => x.id === id);
        if (p) setConfig(p.build());
      }} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_minmax(320px,420px)]">
        <div className="min-w-0">
          <Initializr config={config} setConfig={setConfig} />
        </div>
        <div className="min-w-0">
          <h2 className="label mb-2">Capabilities</h2>
          <CapabilityPicker config={config} setConfig={setConfig} />
        </div>
      </div>

      <ActionBar
        errors={errors.length}
        warnings={warnings.length}
        firstError={errors[0]?.message}
        shared={shared}
        onGenerate={generate}
        onExplore={() => setExploring(true)}
        onShare={share}
      />

      {exploring && (
        <ExploreModal stem={stem} files={files} onClose={() => setExploring(false)} />
      )}
    </div>
  );
}

function Header({ onPreset }: { onPreset: (id: string) => void }) {
  return (
    <header className="flex flex-col gap-4 border-b border-sbx-border pb-5 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-sbx-accent/15 text-lg text-sbx-accent2">
            ⬢
          </span>
          <h1 className="text-xl font-semibold tracking-tight">sbx Kit Initializr</h1>
          <span className="chip text-sbx-muted">schema v3</span>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-sbx-muted">
          A <strong className="text-sbx-text">kit</strong> packages a tool so AI agents running in
          Docker Sandboxes can use it: what to install, which hosts it may reach, which keys it
          needs, and what to tell the agent about it. Fill in the form and download a
          ready-to-build kit. No API key; the output is fully reproducible from the form.
        </p>
        <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-sbx-muted">
          <li><span className="font-semibold text-sbx-accent">1</span> Pick a preset, or start blank</li>
          <li><span className="font-semibold text-sbx-accent">2</span> Name your tool and how it installs</li>
          <li><span className="font-semibold text-sbx-accent">3</span> Adjust capabilities if needed</li>
          <li><span className="font-semibold text-sbx-accent">4</span> <strong className="text-sbx-text">Generate</strong> and follow the README</li>
        </ol>
      </div>
      <div className="shrink-0">
        <div className="label">Start from a preset</div>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              className="chip hover:border-sbx-accent/60"
              title={p.blurb}
              onClick={() => onPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

function ActionBar({
  errors,
  warnings,
  firstError,
  shared,
  onGenerate,
  onExplore,
  onShare,
}: {
  errors: number;
  warnings: number;
  firstError?: string;
  shared: boolean;
  onGenerate: () => void;
  onExplore: () => void;
  onShare: () => void;
}) {
  const ok = errors === 0;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sbx-border bg-sbx-panel/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 lg:px-8">
        <div className="min-w-0 text-sm">
          {ok ? (
            <span className="text-sbx-good">● valid</span>
          ) : (
            <span className="text-sbx-bad" title={firstError}>
              ● {errors} error{errors > 1 ? "s" : ""}
              {firstError ? <span className="ml-2 hidden text-sbx-muted sm:inline">— {firstError}</span> : null}
            </span>
          )}
          {warnings > 0 && (
            <span className="ml-3 text-sbx-warn">▲ {warnings} warning{warnings > 1 ? "s" : ""}</span>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button className="btn-ghost" onClick={onExplore}>
            Explore <kbd className="ml-1 hidden text-[10px] text-sbx-muted sm:inline">⌘␣</kbd>
          </button>
          <button className="btn-ghost" onClick={onShare}>
            {shared ? "✓ Link copied" : "Share"}
          </button>
          <button
            className="btn inline-flex items-center gap-2 bg-sbx-good px-3.5 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50"
            onClick={onGenerate}
            disabled={!ok}
            title={ok ? "Download the kit" : firstError}
          >
            ⬇ Generate <kbd className="ml-1 hidden text-[10px] text-white/70 sm:inline">⌘↵</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
