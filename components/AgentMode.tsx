"use client";

import React from "react";
import { Step, Field, ChoiceCards, TextArea, Toggle } from "./ui";
import { METHOD_LABELS, emptyConfig, type KitConfig } from "@/lib/schema-v3";

/**
 * "Build with an AI agent": hands off to the create-kit-v3 skill running in
 * the user's own agent (Claude Code, OpenAI Codex, or any other). The page
 * stays static and key-free; it only produces commands and a prompt.
 */

type Agent = "claude" | "codex" | "other";

const SPEC_REPO = "https://github.com/docker/sandbox-kit-spec";
const SKILL_URL = `${SPEC_REPO}/blob/main/skills/create-kit-v3/SKILL.md`;

const AGENTS: Record<Agent, { name: string; cli?: string; skillsDir?: string }> = {
  claude: { name: "Claude Code", cli: "claude", skillsDir: "~/.claude/skills" },
  codex: { name: "OpenAI Codex", cli: "codex", skillsDir: "~/.agents/skills" },
  other: { name: "another agent" },
};

function installCommands(agent: Agent): string | null {
  const dir = AGENTS[agent].skillsDir;
  if (!dir) return null;
  return [
    `git clone --depth 1 ${SPEC_REPO}.git /tmp/sandbox-kit-spec 2>/dev/null || git -C /tmp/sandbox-kit-spec pull --ff-only`,
    `mkdir -p ${dir}`,
    `cp -R /tmp/sandbox-kit-spec/skills/create-kit-v3 ${dir}/`,
  ].join("\n");
}

/** Turn what the user changed in the form (not untouched defaults) into prompt details. */
function formDetails(c: KitConfig): string[] {
  const d = emptyConfig(c.kind);
  const out: string[] = [];
  if (c.stem && c.stem !== d.stem) out.push(`Kit name: ${c.stem}`);
  if (c.displayName && c.displayName !== d.displayName) out.push(`Display name: ${c.displayName}`);
  if (c.description) out.push(`Description: ${c.description}`);
  const what =
    c.install.method === "binary"
      ? c.install.binaryUrl && `prebuilt binary from ${c.install.binaryUrl}`
      : c.install.package && `${METHOD_LABELS[c.install.method]} package "${c.install.package}"`;
  if (what) out.push(`Install: ${what}${c.install.cli ? `, command "${c.install.cli}"` : ""}`);
  if (c.versionDefault && c.versionDefault !== d.versionDefault)
    out.push(`Version to pin: ${c.versionDefault}`);
  const runtime = c.net.runtime.filter(Boolean);
  if (runtime.length) out.push(`Hosts the tool calls at runtime: ${runtime.join(", ")}`);
  for (const cr of c.credentials)
    if (cr.envName)
      out.push(
        `Credential: ${cr.envName}${cr.inject.some((i) => i.domain) ? `, injected for ${cr.inject.map((i) => i.domain).filter(Boolean).join(", ")}` : ""}${cr.optional ? " (optional)" : ""}`,
      );
  const env = c.env.filter((v) => v.key);
  if (env.length) out.push(`Environment: ${env.map((v) => `${v.key}=${v.value}`).join(", ")}`);
  // Only state the kind when the user has told us something else too.
  return out.length ? [`Kind: ${c.kind}`, ...out] : out;
}

function buildPrompt(agent: Agent, ask: string, details: string[]): string {
  const lines: string[] = [];
  if (agent === "other") {
    lines.push(
      `Read ${SKILL_URL} (and the RECIPES.md beside it) and follow it to create a Docker Sandbox kit.`,
    );
  } else {
    lines.push("Use the create-kit-v3 skill to create a Docker Sandbox kit.");
  }
  lines.push("", ask.trim() || "Package <your tool> so agents in a Docker Sandbox can use it.");
  if (details.length) {
    lines.push("", "Details:");
    for (const d of details) lines.push(`- ${d}`);
  }
  lines.push(
    "",
    "Write the descriptor and dockerfile in the current directory, then build and verify the kit as the skill describes. Ask me if anything is ambiguous.",
  );
  return lines.join("\n");
}

/** Quote a string for a POSIX shell. */
function shQuote(s: string) {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

export function AgentMode({ config }: { config: KitConfig }) {
  const [agent, setAgent] = React.useState<Agent>("claude");
  const [ask, setAsk] = React.useState("");
  const [useForm, setUseForm] = React.useState(true);
  const [open, setOpen] = React.useState<Set<number>>(() => new Set([1, 2, 3]));
  const toggle = (n: number) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  const details = useForm ? formDetails(config) : [];
  const prompt = buildPrompt(agent, ask, details);
  const install = installCommands(agent);
  const a = AGENTS[agent];

  return (
    <ol className="space-y-6">
      <Step
        idPrefix="agent-step"
        n={1}
        title="Pick your agent"
        summary={a.name}
        open={open.has(1)}
        onToggle={() => toggle(1)}
      >
        <Field
          label="Which agent do you use?"
          help={
            <>
              The kit is written by the <code>create-kit-v3</code> skill, published with the v3
              spec. A skill is a folder of instructions an agent loads when a task matches. This
              one knows the descriptor format, the mixin vs workload choice, and how to build and
              verify a kit. It isn&apos;t tied to one vendor.
            </>
          }
        >
          <ChoiceCards<Agent>
            value={agent}
            onChange={setAgent}
            options={[
              { value: "claude", title: "Claude Code", body: "Anthropic's coding agent." },
              { value: "codex", title: "OpenAI Codex", body: "OpenAI's coding agent (CLI)." },
              {
                value: "other",
                title: "Other agent",
                body: "Cursor, or anything that can read a URL. No install needed.",
              },
            ]}
          />
        </Field>
      </Step>

      <Step
        idPrefix="agent-step"
        n={2}
        title="Install the create-kit-v3 skill"
        summary={install ? `Into ${a.skillsDir}` : "Not needed: the prompt links the skill"}
        open={open.has(2)}
        onToggle={() => toggle(2)}
      >
        {install ? (
          <Field
            label={`Run once, in a terminal`}
            help={
              agent === "codex" ? (
                <>
                  Current Codex releases read user skills from <code>~/.agents/skills</code>.
                  Older releases used <code>~/.codex/skills</code>; copy it there instead if Codex
                  doesn&apos;t list the skill.
                </>
              ) : (
                <>
                  Claude Code loads skills from <code>~/.claude/skills</code> for every project.
                  To keep it to one project, copy into <code>.claude/skills</code> there instead.
                </>
              )
            }
          >
            <CodeBlock code={install} />
          </Field>
        ) : (
          <p className="text-sm text-sbx-muted">
            Nothing to install. The prompt in step 3 tells the agent to read the skill straight
            from{" "}
            <a className="underline underline-offset-4" href={SKILL_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            . If your agent supports skills (Cursor reads <code>.cursor/skills</code>), you can
            copy the folder in instead.
          </p>
        )}
        <p className="mt-4 text-sm text-sbx-muted">
          You&apos;ll also need Docker and the <code>sbx</code> CLI, so the agent can build and
          test the kit.
        </p>
      </Step>

      <Step
        idPrefix="agent-step"
        n={3}
        title="Describe your kit and start the agent"
        summary={ask ? ask.slice(0, 80) : "Describe the tool to package"}
        open={open.has(3)}
        onToggle={() => toggle(3)}
        last
      >
        <div className="space-y-5">
          <Field
            label="What should the kit do?"
            help="Plain words are fine. Name the tool, where it's published, and anything it needs: API keys, hosts it calls, a local model. The agent asks follow-up questions."
          >
            <TextArea
              value={ask}
              onChange={setAsk}
              rows={3}
              placeholder="e.g. Create a mixin kit that installs the ripgrep CLI from its GitHub releases."
            />
          </Field>

          {formDetails(config).length > 0 && (
            <Toggle
              checked={useForm}
              onChange={setUseForm}
              label={`Include what I entered in the form (${formDetails(config).length} details)`}
            />
          )}

          <Field label="Your prompt">
            <CodeBlock code={prompt} wrap />
          </Field>

          {a.cli && (
            <Field
              label={`Or start ${a.name} with it, from your project folder`}
              help={`This runs ${a.cli} with the prompt above as the first message. Run it in the folder where the kit files should go.`}
            >
              <CodeBlock code={`${a.cli} ${shQuote(prompt)}`} />
            </Field>
          )}
        </div>
      </Step>
    </ol>
  );
}

function CodeBlock({ code, wrap = false }: { code: string; wrap?: boolean }) {
  const [copied, setCopied] = React.useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  }
  return (
    <div className="overflow-hidden rounded-lg border border-sbx-border bg-white">
      <div className="flex items-center justify-end border-b border-sbx-border bg-sbx-panel2 px-2 py-1">
        <button
          type="button"
          onClick={copy}
          className="rounded px-2 py-0.5 text-xs font-medium text-sbx-muted hover:text-sbx-ink"
          aria-label="Copy to clipboard"
        >
          {copied ? "✓ Copied" : "Copy"}
        </button>
      </div>
      <pre
        className={`max-h-72 overflow-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed text-sbx-ink ${
          wrap ? "whitespace-pre-wrap break-words" : ""
        }`}
      >
        {code}
      </pre>
    </div>
  );
}
