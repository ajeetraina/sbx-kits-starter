"use client";

import React from "react";
import {
  Field,
  TextInput,
  TextArea,
  StringList,
  Segmented,
  ChoiceCards,
  Disclosure,
} from "./ui";
import {
  METHOD_NETWORK,
  METHOD_HELP,
  METHOD_LABELS,
  type KitConfig,
  type InstallMethod,
  type KitKind,
} from "@/lib/schema-v3";
import { presets } from "@/lib/presets";

type Props = {
  config: KitConfig;
  setConfig: React.Dispatch<React.SetStateAction<KitConfig>>;
};

function usePatch(setConfig: Props["setConfig"]) {
  return (p: Partial<KitConfig>) => setConfig((c) => ({ ...c, ...p }));
}

/* ------------------------------------------------------------------ Step 1 */

export function StepKind({
  config,
  setConfig,
  presetId,
  onPreset,
}: Props & { presetId: string | null; onPreset: (id: string) => void }) {
  const patch = usePatch(setConfig);
  const chosen = presets.find((p) => p.id === presetId);
  return (
    <div className="space-y-6">
      <Field
        label="Start from a preset"
        hint="optional"
        help="A preset fills in the whole form for a common kind of kit. You can change anything afterwards. Picking one replaces what you've entered so far."
      >
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              title={p.blurb}
              onClick={() => onPreset(p.id)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                p.id === presetId
                  ? "border-sbx-ink bg-sbx-ink text-white"
                  : "border-sbx-border bg-white text-sbx-text hover:border-sbx-ink/40"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {chosen && <p className="help">{chosen.blurb}</p>}
      </Field>

      <Field
        label="What kind of kit?"
        help={
          <>
            <p>
              <strong>Not sure? Pick Mixin.</strong> Most kits add a tool to an agent that
              already exists, such as Claude Code, Codex or Gemini.
            </p>
            <p className="mt-1.5">
              A <strong>mixin</strong> is layered on top of a sandbox. It brings your tool plus the
              env vars, network access, credentials and agent instructions it needs, and it works
              with any agent.
            </p>
            <p className="mt-1.5">
              A <strong>workload</strong> is the base of a sandbox. It owns the whole filesystem
              and the command that starts the agent. You only need one when packaging a new agent
              itself.
            </p>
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
              body: "Add a tool to any agent sandbox.",
              example: "ripgrep, a database CLI, an SDK.",
            },
            {
              value: "workload",
              title: "Workload",
              body: "Package a new agent and its base image.",
              example: "a new coding agent for sbx to run.",
            },
          ]}
        />
      </Field>
    </div>
  );
}

/* ------------------------------------------------------------------ Step 2 */

export function StepDescribe({ config, setConfig }: Props) {
  const patch = usePatch(setConfig);
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Name"
          help={
            <>
              Lowercase letters, digits and dashes, such as <code>my-kit</code>. It names the
              generated files (<code>my-kit.yaml</code>, <code>my-kit.dockerfile</code>) and the
              kit itself.
            </>
          }
        >
          <TextInput value={config.stem} onChange={(stem) => patch({ stem })} placeholder="my-kit" mono />
        </Field>
        <Field label="Display name" help="The human-friendly name people see when choosing a kit.">
          <TextInput
            value={config.displayName}
            onChange={(displayName) => patch({ displayName })}
            placeholder="My Kit"
          />
        </Field>
      </div>

      <Field label="Description" help="One sentence on what this kit gives the agent. It helps people pick your kit.">
        <TextArea
          value={config.description}
          onChange={(description) => patch({ description })}
          placeholder="One line on what this kit adds to an agent."
          rows={2}
        />
      </Field>

      <Disclosure label="More options: source and license">
        <div className="grid gap-5 sm:grid-cols-2">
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
      </Disclosure>
    </div>
  );
}

/* ------------------------------------------------------------------ Step 3 */

export function StepInstall({ config, setConfig }: Props) {
  const patch = usePatch(setConfig);
  const patchInstall = (p: Partial<KitConfig["install"]>) =>
    setConfig((c) => ({ ...c, install: { ...c.install, ...p } }));
  const m = config.install.method;

  // Switching install method re-seeds the install-phase hosts (user still edits).
  function setMethod(method: InstallMethod) {
    setConfig((c) => ({
      ...c,
      install: { ...c.install, method },
      net: { ...c.net, install: [...METHOD_NETWORK[method]] },
    }));
  }

  return (
    <div className="space-y-5">
      <Field
        label="How is your tool distributed?"
        help={
          <>
            {METHOD_HELP[m]} Changing this also resets the download hosts in{" "}
            <em>Network policy</em> (step 4) to match.
          </>
        }
      >
        <Segmented<InstallMethod>
          value={m}
          onChange={setMethod}
          options={(["python", "node", "go", "binary"] as InstallMethod[]).map((v) => ({
            value: v,
            label: METHOD_LABELS[v],
          }))}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        {m !== "binary" ? (
          <Field
            label={m === "go" ? "Module path" : "Package"}
            help={
              m === "go"
                ? "The path you would pass to go install, such as example.com/org/cmd."
                : `The name you would pass to ${m === "node" ? "npm install" : "pip install"}.`
            }
          >
            <TextInput
              value={config.install.package}
              onChange={(pkg) => patchInstall({ package: pkg })}
              placeholder={m === "go" ? "example.com/org/cmd" : "your-package"}
              mono
            />
          </Field>
        ) : (
          <Field
            label="Download URL"
            help={
              <>
                A direct link to the release binary. <code>{"${VERSION}"}</code> is replaced
                with the version you pin below.
              </>
            }
          >
            <TextInput
              value={config.install.binaryUrl}
              onChange={(binaryUrl) => patchInstall({ binaryUrl })}
              placeholder="https://github.com/org/repo/releases/download/v${VERSION}/tool"
              mono
            />
          </Field>
        )}
        <Field
          label="Command name"
          help={
            <>
              The command the agent runs. The build checks that{" "}
              <code>{config.install.cli || "your-cli"} --version</code> works and puts it on the
              PATH.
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
      </div>

      <Field
        label="Version"
        help="The version of your tool to install. It is also the tag the kit is published under. People can override it at build time."
      >
        <TextInput
          value={config.versionDefault}
          onChange={(versionDefault) => patch({ versionDefault })}
          placeholder="1.0.0"
          mono
        />
      </Field>

      {config.kind === "workload" && (
        <div className="grid gap-5 sm:grid-cols-2">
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
            help="The command that starts your agent when the sandbox runs. Space-separated, or a JSON array."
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

      <Disclosure label="More options: environment variables and version rules">
        <Field
          label="Environment variables"
          help="Set inside the sandbox for the agent and your tool. Don't put secrets here: add them under Credentials in step 4, so the key never enters the sandbox."
        >
          <EnvEditor config={config} setConfig={setConfig} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Version pattern"
            hint="regex"
            help="Any version someone passes at build time must match this. The default accepts semver like 1.2.3."
          >
            <TextInput
              value={config.versionPattern}
              onChange={(versionPattern) => patch({ versionPattern })}
              placeholder="^[0-9]+\.[0-9]+\.[0-9]+$"
              mono
            />
          </Field>
          <Field
            label="Build arg"
            help="The Dockerfile ARG that receives the version. The default is fine unless your recipe needs a specific name."
          >
            <TextInput
              value={config.buildArg}
              onChange={(buildArg) => patch({ buildArg })}
              placeholder="PKG_VERSION"
              mono
            />
          </Field>
        </div>
      </Disclosure>
    </div>
  );
}

function EnvEditor({ config, setConfig }: Props) {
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
