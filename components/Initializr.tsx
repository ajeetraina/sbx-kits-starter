"use client";

import React from "react";
import { Field, TextInput, TextArea, StringList, Section, Segmented, ChoiceCards } from "./ui";
import {
  METHOD_NETWORK,
  METHOD_HELP,
  METHOD_LABELS,
  type KitConfig,
  type InstallMethod,
  type KitKind,
} from "@/lib/schema-v3";

export function Initializr({
  config,
  setConfig,
}: {
  config: KitConfig;
  setConfig: React.Dispatch<React.SetStateAction<KitConfig>>;
}) {
  const patch = (p: Partial<KitConfig>) => setConfig((c) => ({ ...c, ...p }));
  const patchInstall = (p: Partial<KitConfig["install"]>) =>
    setConfig((c) => ({ ...c, install: { ...c.install, ...p } }));

  // Switching install method re-seeds the install-phase hosts (user still edits).
  function setMethod(method: InstallMethod) {
    setConfig((c) => ({
      ...c,
      install: { ...c.install, method },
      net: { ...c.net, install: [...METHOD_NETWORK[method]] },
    }));
  }

  return (
    <div className="space-y-4">
      <Section title="Kit" subtitle="what you're building">
        <div className="space-y-4">
          <Field
            label="Kind"
            help={
              <>
                Not sure? Pick <strong className="text-sbx-text">Mixin</strong>. Most kits add a
                tool to an agent that already exists. You only need a workload if you are
                packaging a new agent itself.
              </>
            }
          >
            <ChoiceCards<KitKind>
              value={config.kind}
              onChange={(kind) => patch({ kind })}
              options={[
                {
                  value: "mixin",
                  title: "Mixin",
                  badge: "Most common",
                  body: "An add-on layered onto any agent sandbox (Claude Code, Codex, Gemini…). It adds your CLI or library, plus the env vars, network access, credentials and instructions it needs.",
                  example: "add ripgrep, a database CLI, or an SDK to every agent.",
                },
                {
                  value: "workload",
                  title: "Workload",
                  body: "The base of a sandbox: it owns the whole filesystem and the command that starts the agent. Mixins are layered on top of it.",
                  example: "package a new coding agent that sbx can run.",
                },
              ]}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Name"
              hint="filename stem · lowercase"
              help="Lowercase letters, digits and dashes. Names the generated files and the kit."
            >
              <TextInput
                value={config.stem}
                onChange={(stem) => patch({ stem })}
                placeholder="my-kit"
                mono
              />
            </Field>
            <Field label="Display name" help="The human-friendly name shown to users.">
              <TextInput
                value={config.displayName}
                onChange={(displayName) => patch({ displayName })}
                placeholder="My Kit"
              />
            </Field>
          </div>

          <Field label="Description">
            <TextArea
              value={config.description}
              onChange={(description) => patch({ description })}
              placeholder="One line on what this kit adds to an agent."
              rows={2}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Source URL" help="Where the tool's code lives. Optional.">
              <TextInput
                value={config.sourceUrl}
                onChange={(sourceUrl) => patch({ sourceUrl })}
                placeholder="https://github.com/you/repo"
                mono
              />
            </Field>
            <Field label="Licenses" help="SPDX identifiers, such as MIT or Apache-2.0.">
              <StringList
                values={config.licenses}
                onChange={(licenses) => patch({ licenses })}
                placeholder="Apache-2.0"
              />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Version" subtitle="which version of the tool to install">
        <p className="help mb-4 mt-0">
          The kit pins one version of your tool. Users can override it at build time, and
          it also becomes the published image tag. The defaults work for most semver tools.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Default" help="The version installed unless overridden.">
            <TextInput
              value={config.versionDefault}
              onChange={(versionDefault) => patch({ versionDefault })}
              placeholder="1.0.0"
              mono
            />
          </Field>
          <Field label="Pattern" hint="regex" help="Overrides must match this.">
            <TextInput
              value={config.versionPattern}
              onChange={(versionPattern) => patch({ versionPattern })}
              placeholder="^[0-9]+\.[0-9]+\.[0-9]+$"
              mono
            />
          </Field>
          <Field label="Build arg" help="Dockerfile ARG that receives the version.">
            <TextInput
              value={config.buildArg}
              onChange={(buildArg) => patch({ buildArg })}
              placeholder="PKG_VERSION"
              mono
            />
          </Field>
        </div>
      </Section>

      <Section title="Install" subtitle="how your tool gets into the sandbox">
        <div className="space-y-4">
          <Field label="Method" help={METHOD_HELP[config.install.method]}>
            <Segmented<InstallMethod>
              value={config.install.method}
              onChange={setMethod}
              options={(["python", "node", "go", "binary"] as InstallMethod[]).map((m) => ({
                value: m,
                label: METHOD_LABELS[m],
              }))}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            {config.install.method !== "binary" && (
              <Field
                label={config.install.method === "go" ? "Module path" : "Package"}
                hint={config.install.method === "go" ? "go module" : "name on registry"}
                help={
                  config.install.method === "go"
                    ? "The path you would pass to go install."
                    : `The name you would pass to ${config.install.method === "node" ? "npm install" : "pip install"}.`
                }
              >
                <TextInput
                  value={config.install.package}
                  onChange={(pkg) => patchInstall({ package: pkg })}
                  placeholder={
                    config.install.method === "go" ? "example.com/org/cmd" : "your-package"
                  }
                  mono
                />
              </Field>
            )}
            <Field
              label="CLI"
              hint="launcher to verify / put on PATH"
              help={
                <>
                  The command the agent runs. The build checks that <code>{config.install.cli || "your-cli"} --version</code> works.
                </>
              }
            >
              <TextInput
                value={config.install.cli}
                onChange={(cli) => patchInstall({ cli })}
                placeholder="your-cli"
                mono
              />
            </Field>
            {config.install.method === "binary" && (
              <Field
                label="Download URL"
                hint="${VERSION} is interpolated"
                help="A direct link to the release binary. ${VERSION} is replaced with the pinned version."
              >
                <TextInput
                  value={config.install.binaryUrl}
                  onChange={(binaryUrl) => patchInstall({ binaryUrl })}
                  placeholder="https://github.com/org/repo/releases/download/v${VERSION}/tool"
                  mono
                />
              </Field>
            )}
          </div>

          {config.kind === "workload" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Base image" help="The OS image your workload starts from.">
                <TextInput
                  value={config.baseImage}
                  onChange={(baseImage) => patch({ baseImage })}
                  placeholder="docker.io/library/debian:trixie-slim"
                  mono
                />
              </Field>
              <Field
                label="Entrypoint"
                hint="argv, or a JSON array"
                help="The command that starts your agent when the sandbox runs."
              >
                <TextInput
                  value={config.entrypoint}
                  onChange={(entrypoint) => patch({ entrypoint })}
                  placeholder="your-agent --serve"
                  mono
                />
              </Field>
            </div>
          )}

          <Field
            label="Environment variables"
            hint="→ ENV in the dockerfile"
            help="Set in the sandbox for the agent and your tool. Don't put secrets here: use Credentials instead."
          >
            <EnvEditor config={config} setConfig={setConfig} />
          </Field>
        </div>
      </Section>
    </div>
  );
}

function EnvEditor({
  config,
  setConfig,
}: {
  config: KitConfig;
  setConfig: React.Dispatch<React.SetStateAction<KitConfig>>;
}) {
  const env = config.env;
  const set = (i: number, key: string, value: string) =>
    setConfig((c) => {
      const next = [...c.env];
      next[i] = { key, value };
      return { ...c, env: next };
    });
  const remove = (i: number) =>
    setConfig((c) => ({ ...c, env: c.env.filter((_, j) => j !== i) }));
  const add = () => setConfig((c) => ({ ...c, env: [...c.env, { key: "", value: "" }] }));

  return (
    <div className="space-y-2">
      {env.map((v, i) => (
        <div key={i} className="flex gap-2">
          <input
            className="input font-mono"
            value={v.key}
            placeholder="KEY"
            onChange={(e) => set(i, e.target.value, v.value)}
          />
          <input
            className="input font-mono"
            value={v.value}
            placeholder="value"
            onChange={(e) => set(i, v.key, e.target.value)}
          />
          <button
            type="button"
            className="btn-ghost btn-sm shrink-0"
            onClick={() => remove(i)}
            aria-label="Remove"
          >
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-sm" onClick={add}>
        + Add variable
      </button>
    </div>
  );
}
