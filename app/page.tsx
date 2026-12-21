"use client";

import React from "react";
import JSZip from "jszip";
import { StepKind, StepDescribe, StepInstall } from "@/components/Initializr";
import { CapabilityPicker } from "@/components/CapabilityPicker";
import { AgentMode } from "@/components/AgentMode";
import { ExploreModal } from "@/components/ExploreModal";
import { Step, HelpButton } from "@/components/ui";
import { DockerCombinationMark, DockerSymbolTile } from "@/components/DockerLogo";
import {
  emptyConfig,
  validateConfig,
  METHOD_LABELS,
  type KitConfig,
  type Issue,
} from "@/lib/schema-v3";
import { buildKitFiles } from "@/lib/kit-export-v3";
import { encodeConfig, decodeConfig } from "@/lib/share";
import { presets } from "@/lib/presets";

const ALL_STEPS = [1, 2, 3, 4];
const GITHUB_URL = "https://github.com/ajeetraina/sbx-kits-starter";

export default function Home() {
  const [config, setConfig] = React.useState<KitConfig>(() => emptyConfig("mixin"));
  const [exploring, setExploring] = React.useState(false);
  const [shared, setShared] = React.useState(false);
  const [mode, setMode] = React.useState<"form" | "agent">("form");
  const [presetId, setPresetId] = React.useState<string | null>(null);
  const [openSteps, setOpenSteps] = React.useState<Set<number>>(() => new Set([1]));
  // Steps the user has opened at least once; only those show their errors in red.
  const [visited, setVisited] = React.useState<Set<number>>(() => new Set([1]));
  React.useEffect(() => {
    setVisited((v) => (Array.from(openSteps).every((n) => v.has(n)) ? v : new Set([...v, ...openSteps])));
  }, [openSteps]);

  // Hydrate from a share link (#<encoded>) on first load.
  React.useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      const decoded = decodeConfig(hash);
      if (decoded) {
        setConfig(decoded);
        setOpenSteps(new Set(ALL_STEPS));
      }
    }
  }, []);

  const issues = React.useMemo(() => validateConfig(config), [config]);
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  const files = React.useMemo(() => buildKitFiles(config), [config]);
  const stem = config.stem || "my-kit";

  const errorsByStep = React.useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const i of errors) counts[stepOf(i)]++;
    return counts;
  }, [errors]);

  const toggleStep = (n: number) =>
    setOpenSteps((s) => {
      const next = new Set(s);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  const goTo = (n: number, closeCurrent?: number) => {
    setOpenSteps((s) => {
      const next = new Set(s);
      if (closeCurrent) next.delete(closeCurrent);
      next.add(n);
      return next;
    });
    requestAnimationFrame(() =>
      document.getElementById(`step-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const allOpen = openSteps.size === ALL_STEPS.length;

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

  // Keyboard shortcuts: ⌘/Ctrl+↵ download, ⌘/Ctrl+Space preview.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (errors.length === 0) void generate();
      } else if (e.code === "Space") {
        e.preventDefault();
        setExploring(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, stem, errors.length]);

  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const capabilities = [
    config.net.install.filter(Boolean).length + config.net.runtime.filter(Boolean).length > 0 &&
      "Network",
    config.agentContext.enabled && "Agent context",
    config.credentials.length > 0 && plural(config.credentials.length, "credential"),
    config.homeFiles.length > 0 && plural(config.homeFiles.length, "file"),
    config.requires.filter(Boolean).length > 0 && "Requirements",
  ].filter(Boolean) as string[];

  const presetLabel = presets.find((p) => p.id === presetId)?.label;
  const installTarget =
    (config.install.method === "binary" ? config.install.cli : config.install.package) ||
    "not set yet";

  return (
    <div className="pb-32">
      <TopBar />
      <main className="mx-auto max-w-3xl px-4 sm:px-6">
        <Hero />

        <ModeSwitch mode={mode} onChange={setMode} />

        <div hidden={mode !== "agent"}>
          <AgentMode config={config} />
        </div>
        <div hidden={mode !== "form"}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-sbx-ink">Build your kit in 4 steps</h2>
          <button
            type="button"
            className="text-sm text-sbx-muted underline decoration-sbx-border underline-offset-4 hover:text-sbx-ink"
            onClick={() => setOpenSteps(allOpen ? new Set() : new Set(ALL_STEPS))}
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </button>
        </div>

        <ol className="space-y-6">
          <Step
            n={1}
            title="Choose a kind of kit"
            summary={`${config.kind === "mixin" ? "Mixin" : "Workload"}${
              presetLabel ? ` · from preset “${presetLabel}”` : ""
            }`}
            open={openSteps.has(1)}
            onToggle={() => toggleStep(1)}
            errors={visited.has(1) ? errorsByStep[1] : 0}
            onContinue={() => goTo(2, 1)}
            continueLabel="Continue to step 2"
          >
            <StepKind
              config={config}
              setConfig={setConfig}
              presetId={presetId}
              onPreset={(id) => {
                const p = presets.find((x) => x.id === id);
                if (p) {
                  setConfig(p.build());
                  setPresetId(id);
                }
              }}
            />
          </Step>

          <Step
            n={2}
            title="Name and describe it"
            summary={`${config.stem || "—"} · ${config.displayName || "no display name"}`}
            open={openSteps.has(2)}
            onToggle={() => toggleStep(2)}
            errors={visited.has(2) ? errorsByStep[2] : 0}
            onContinue={() => goTo(3, 2)}
            continueLabel="Continue to step 3"
          >
            <StepDescribe config={config} setConfig={setConfig} />
          </Step>

          <Step
            n={3}
            title="Tell it how to install your tool"
            summary={`${METHOD_LABELS[config.install.method]} · ${installTarget} @ ${
              config.versionDefault || "?"
            }`}
            open={openSteps.has(3)}
            onToggle={() => toggleStep(3)}
            errors={visited.has(3) ? errorsByStep[3] : 0}
            onContinue={() => goTo(4, 3)}
            continueLabel="Continue to step 4"
          >
            <StepInstall config={config} setConfig={setConfig} />
          </Step>

          <Step
            n={4}
            title="Add capabilities"
            summary={capabilities.length ? capabilities.join(" · ") : "None"}
            open={openSteps.has(4)}
            onToggle={() => toggleStep(4)}
            errors={visited.has(4) ? errorsByStep[4] : 0}
            last
          >
            <CapabilityPicker config={config} setConfig={setConfig} />
            <div className="mt-6 rounded-lg bg-sbx-panel2 px-4 py-3 text-sm text-sbx-muted">
              Done? Use <strong className="text-sbx-ink">Preview files</strong> to check the
              output, then <strong className="text-sbx-ink">Download kit</strong>. The zip includes
              a README with the build, run and publish commands.
            </div>
          </Step>
        </ol>
        </div>
      </main>

      {mode === "form" && (
      <ActionBar
        errors={errors.length}
        warnings={warnings.length}
        firstError={errors[0]?.message}
        onFixFirst={() => errors[0] && goTo(stepOf(errors[0]))}
        shared={shared}
        onGenerate={generate}
        onExplore={() => setExploring(true)}
        onShare={share}
      />
      )}

      {exploring && (
        <ExploreModal stem={stem} files={files} onClose={() => setExploring(false)} />
      )}
    </div>
  );
}

function ModeSwitch({
  mode,
  onChange,
}: {
  mode: "form" | "agent";
  onChange: (m: "form" | "agent") => void;
}) {
  const opts = [
    { value: "form" as const, title: "Fill in a form", body: "Answer 4 steps, download the kit. Nothing to install." },
    { value: "agent" as const, title: "Build with an AI agent", body: "Claude Code, OpenAI Codex or another agent writes and tests it for you." },
  ];
  return (
    <div role="tablist" aria-label="How do you want to build your kit?" className="mb-8 grid gap-2 rounded-xl border border-sbx-border bg-sbx-panel p-1.5 sm:grid-cols-2">
      {opts.map((o) => {
        const active = o.value === mode;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-4 py-3 text-left transition ${
              active ? "bg-sbx-ink text-white" : "text-sbx-ink hover:bg-sbx-panel2"
            }`}
          >
            <span className="block text-sm font-semibold">{o.title}</span>
            <span className={`mt-0.5 block text-xs ${active ? "text-white/70" : "text-sbx-muted"}`}>
              {o.body}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Which step a validation issue belongs to. */
function stepOf(issue: Issue): number {
  const p = issue.path;
  if (p === "name" || p === "description" || p === "licenses") return 2;
  if (p.startsWith("credentials") || p.startsWith("homeFiles")) return 4;
  return 3; // version.*, install.*, env, baseImage
}

function TopBar() {
  return (
    <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
      <a href="/" className="flex items-center text-sbx-ink" aria-label="sbx Kit Initializr home">
        <DockerCombinationMark height={24} />
        <span aria-hidden className="mx-4 h-6 w-px bg-sbx-ink/25" />
        <span className="text-[15px] font-semibold tracking-tight">Kit Initializr</span>
        <span className="ml-2.5 rounded border border-sbx-ink/70 px-1.5 text-[10px] font-semibold uppercase leading-4">
          schema v3
        </span>
      </a>
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noreferrer"
        className="text-sm text-sbx-muted hover:text-sbx-ink"
      >
        GitHub ↗
      </a>
    </header>
  );
}

function Hero() {
  const [open, setOpen] = React.useState(false);
  return (
    <section className="pb-10 pt-6 text-center sm:pt-10">
      <DockerSymbolTile size={72} className="mx-auto mb-6" />
      <h1 className="text-4xl font-bold tracking-tight text-sbx-ink sm:text-5xl">
        Build a Docker Sandbox kit
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-base text-sbx-muted">
        Package a tool so AI agents running in Docker Sandboxes can use it. Fill in a short form,
        or let your AI agent build it. No sign-in, no API key.
      </p>
      <div className="mt-4 inline-flex items-center gap-1.5 text-sm text-sbx-muted">
        What is a kit?
        <HelpButton open={open} onClick={() => setOpen((o) => !o)} label="what a kit is" />
      </div>
      {open && (
        <div className="help-panel mx-auto mt-3 max-w-xl text-left text-sm">
          A <strong>kit</strong> is a small, versioned package that sbx layers into an
          agent&apos;s sandbox. It says what to install, which hosts the sandbox may reach, which
          API keys to inject, and what to tell the agent about the tool. You get a{" "}
          <code>&lt;name&gt;.yaml</code> descriptor and a <code>&lt;name&gt;.dockerfile</code>{" "}
          that you build and publish like any image.
        </div>
      )}
    </section>
  );
}

function ActionBar({
  errors,
  warnings,
  firstError,
  onFixFirst,
  shared,
  onGenerate,
  onExplore,
  onShare,
}: {
  errors: number;
  warnings: number;
  firstError?: string;
  onFixFirst: () => void;
  shared: boolean;
  onGenerate: () => void;
  onExplore: () => void;
  onShare: () => void;
}) {
  const ok = errors === 0;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sbx-border bg-sbx-panel/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="min-w-0 truncate text-sm">
          {ok ? (
            <span className="text-sbx-good">● Ready to download</span>
          ) : (
            <button
              type="button"
              className="truncate text-left text-sbx-bad hover:underline"
              title={firstError}
              onClick={onFixFirst}
            >
              ● {errors} to fix
              {firstError ? <span className="ml-1.5 hidden text-sbx-muted sm:inline">· {firstError}</span> : null}
            </button>
          )}
          {ok && warnings > 0 && (
            <span className="ml-3 text-sbx-warn">▲ {warnings} suggestion{warnings > 1 ? "s" : ""}</span>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button className="btn-ghost hidden sm:inline-flex" onClick={onShare}>
            {shared ? "✓ Link copied" : "Share"}
          </button>
          <button className="btn-ghost" onClick={onExplore}>
            Preview files
          </button>
          <button
            className="btn-primary"
            onClick={onGenerate}
            disabled={!ok}
            title={ok ? "Download the kit as a zip" : firstError}
          >
            Download kit
          </button>
        </div>
      </div>
    </div>
  );
}
