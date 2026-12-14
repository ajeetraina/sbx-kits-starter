"use client";

import React from "react";
import { Field, TextInput, TextArea, StringList, Section, Segmented } from "./ui";
import {
  METHOD_NETWORK,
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
          <Field label="Kind">
            <Segmented<KitKind>
              value={config.kind}
              onChange={(kind) => patch({ kind })}
              options={[
                { value: "mixin", label: "Mixin (overlay)" },
                { value: "workload", label: "Workload (base)" },
              ]}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" hint="filename stem · lowercase">
              <TextInput
                value={config.stem}
                onChange={(stem) => patch({ stem })}
                placeholder="my-kit"
                mono
              />
            </Field>
            <Field label="Display name">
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
            <Field label="Source URL">
              <TextInput
                value={config.sourceUrl}
                onChange={(sourceUrl) => patch({ sourceUrl })}
                placeholder="https://github.com/you/repo"
                mono
              />
            </Field>
            <Field label="Licenses">
              <StringList
                values={config.licenses}
                onChange={(licenses) => patch({ licenses })}
                placeholder="Apache-2.0"
              />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Version" subtitle="the pinned arg">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Default">
            <TextInput
              value={config.versionDefault}
              onChange={(versionDefault) => patch({ versionDefault })}
              placeholder="1.0.0"
              mono
            />
          </Field>
          <Field label="Pattern" hint="regex">
            <TextInput
              value={config.versionPattern}
              onChange={(versionPattern) => patch({ versionPattern })}
              placeholder="^[0-9]+\.[0-9]+\.[0-9]+$"
              mono
            />
          </Field>
          <Field label="Build arg">
            <TextInput
              value={config.buildArg}
              onChange={(buildArg) => patch({ buildArg })}
              placeholder="PKG_VERSION"
              mono
            />
          </Field>
        </div>
      </Section>

      <Section title="Install" subtitle="drives the dockerfile">
        <div className="space-y-4">
          <Field label="Method">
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
            <Field label="CLI" hint="launcher to verify / put on PATH">
              <TextInput
                value={config.install.cli}
                onChange={(cli) => patchInstall({ cli })}
                placeholder="your-cli"
                mono
              />
            </Field>
            {config.install.method === "binary" && (
              <Field label="Download URL" hint="${VERSION} is interpolated">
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
              <Field label="Base image">
                <TextInput
                  value={config.baseImage}
                  onChange={(baseImage) => patch({ baseImage })}
                  placeholder="docker.io/library/debian:trixie-slim"
                  mono
                />
              </Field>
              <Field label="Entrypoint" hint="argv, or a JSON array">
                <TextInput
                  value={config.entrypoint}
                  onChange={(entrypoint) => patch({ entrypoint })}
                  placeholder="your-agent --serve"
                  mono
                />
              </Field>
            </div>
          )}

          <Field label="Environment variables" hint="→ ENV in the dockerfile">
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
