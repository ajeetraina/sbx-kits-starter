"use client";

import React from "react";
import { Field, TextInput, TextArea, StringList, Toggle, AccordionItem } from "./ui";
import type { KitConfig, CredentialConfig } from "@/lib/schema-v3";

/** Step 4: each capability is a collapsible row with a one-line status. */
export function CapabilityPicker({
  config,
  setConfig,
}: {
  config: KitConfig;
  setConfig: React.Dispatch<React.SetStateAction<KitConfig>>;
}) {
  const patch = (p: Partial<KitConfig>) => setConfig((c) => ({ ...c, ...p }));
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const installHosts = config.net.install.filter(Boolean).length;
  const runtimeHosts = config.net.runtime.filter(Boolean).length;

  return (
    <div>
      <p className="mb-2 text-sm text-sbx-muted">
        Optional extras. The defaults are filled in for you, so open one only if your tool needs
        it.
      </p>
      <div>
        <AccordionItem
          title="Network policy"
          active={installHosts + runtimeHosts > 0}
          summary={`${plural(installHosts, "build host")} · ${plural(runtimeHosts, "runtime host")}`}
        >
          <Intro>
            Sandboxes block the internet by default. List the hosts the build downloads from and
            the hosts your tool calls while running.
          </Intro>
          <div className="space-y-4">
            <Field
              label="Build-time hosts"
              help="Reached only while the kit is built, such as package registries. Prefilled from the install method in step 3."
            >
              <StringList
                values={config.net.install}
                onChange={(install) => setConfig((c) => ({ ...c, net: { ...c.net, install } }))}
                placeholder="pypi.org"
              />
            </Field>
            <Field
              label="Runtime hosts"
              help="Reached by the agent while it uses your tool, such as your product's API. Use host.docker.internal:<port> for a service on your machine."
            >
              <StringList
                values={config.net.runtime}
                onChange={(runtime) => setConfig((c) => ({ ...c, net: { ...c.net, runtime } }))}
                placeholder="api.example.com"
              />
            </Field>
          </div>
        </AccordionItem>

        <AccordionItem
          title="Agent context"
          active={config.agentContext.enabled}
          summary={config.agentContext.enabled ? "On" : "Off"}
        >
          <Intro>
            Markdown the agent reads at startup, so it knows your tool exists and how to use it.
            Recommended for mixins.
          </Intro>
          <div className="space-y-3">
            <Toggle
              checked={config.agentContext.enabled}
              onChange={(enabled) =>
                setConfig((c) => ({ ...c, agentContext: { ...c.agentContext, enabled } }))
              }
              label={`Include ${config.stem || "my-kit"}-context.md`}
            />
            {config.agentContext.enabled && (
              <TextArea
                value={config.agentContext.body}
                onChange={(body) =>
                  setConfig((c) => ({ ...c, agentContext: { ...c.agentContext, body } }))
                }
                placeholder={"## " + (config.displayName || "My Kit") + "\n\nWhat the agent can now do..."}
                rows={6}
              />
            )}
          </div>
        </AccordionItem>

        <AccordionItem
          title="Credentials"
          active={config.credentials.length > 0}
          summary={config.credentials.length ? plural(config.credentials.length, "key") : "None"}
        >
          <Intro>
            API keys the sandbox proxy adds to your tool&apos;s requests. The secret itself never
            enters the sandbox. Skip this if your tool needs no keys.
          </Intro>
          <CredentialEditor config={config} setConfig={setConfig} />
        </AccordionItem>

        <AccordionItem
          title="Files in the agent's home"
          active={config.homeFiles.length > 0}
          summary={config.homeFiles.length ? plural(config.homeFiles.length, "file") : "None"}
        >
          <Intro>
            Config files placed in the agent&apos;s home directory, such as default settings for
            your tool. Usually not needed.
          </Intro>
          <FileEditor config={config} setConfig={setConfig} />
        </AccordionItem>

        <AccordionItem
          title="Requirements on the base"
          active={config.requires.filter(Boolean).length > 0}
          summary={config.requires.filter(Boolean).length ? plural(config.requires.filter(Boolean).length, "requirement") : "None"}
        >
          <Intro>
            What must already exist in the base sandbox for this kit to work. Leave it empty
            unless you&apos;re sure: every requirement narrows where the kit can run.
          </Intro>
          <Field label="Required provides" hint="such as python@3">
            <StringList
              values={config.requires}
              onChange={(requires) => patch({ requires })}
              placeholder="python@3"
            />
          </Field>
        </AccordionItem>
      </div>
    </div>
  );
}

function Intro({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 text-sm leading-relaxed text-sbx-muted">{children}</p>;
}

function CredentialEditor({
  config,
  setConfig,
}: {
  config: KitConfig;
  setConfig: React.Dispatch<React.SetStateAction<KitConfig>>;
}) {
  const creds = config.credentials;
  const update = (i: number, p: Partial<CredentialConfig>) =>
    setConfig((c) => {
      const next = [...c.credentials];
      next[i] = { ...next[i], ...p };
      return { ...c, credentials: next };
    });
  const remove = (i: number) =>
    setConfig((c) => ({ ...c, credentials: c.credentials.filter((_, j) => j !== i) }));
  const add = () =>
    setConfig((c) => ({
      ...c,
      credentials: [
        ...c.credentials,
        {
          service: "",
          description: "",
          envName: "",
          optional: true,
          inject: [{ domain: "", scheme: "bearer" }],
        },
      ],
    }));

  return (
    <div className="space-y-4">
      {creds.map((cr, i) => (
        <div key={i} className="rounded-lg border border-sbx-border bg-sbx-panel2 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-sbx-muted">
              Credential {i + 1}
            </span>
            <button className="btn-ghost btn-sm" onClick={() => remove(i)}>
              ✕ Remove
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Service">
              <TextInput value={cr.service} onChange={(service) => update(i, { service })} placeholder="my-service" mono />
            </Field>
            <Field label="Env var">
              <TextInput value={cr.envName} onChange={(envName) => update(i, { envName })} placeholder="MY_SERVICE_API_KEY" mono />
            </Field>
          </div>
          <Field label="Description">
            <TextInput value={cr.description} onChange={(description) => update(i, { description })} placeholder="API key for the service" />
          </Field>
          <Field label="Inject for domains">
            <StringList
              values={cr.inject.map((inj) => inj.domain)}
              onChange={(domains) =>
                update(i, {
                  inject: domains.map((domain, j) => ({
                    domain,
                    scheme: cr.inject[j]?.scheme ?? "bearer",
                  })),
                })
              }
              placeholder="api.example.com"
            />
          </Field>
          <Toggle
            checked={cr.optional}
            onChange={(optional) => update(i, { optional })}
            label="Optional (the kit can run without it)"
          />
        </div>
      ))}
      <button type="button" className="btn-ghost btn-sm" onClick={add}>
        + Add credential
      </button>
    </div>
  );
}

function FileEditor({
  config,
  setConfig,
}: {
  config: KitConfig;
  setConfig: React.Dispatch<React.SetStateAction<KitConfig>>;
}) {
  const files = config.homeFiles;
  const update = (i: number, p: Partial<{ path: string; content: string }>) =>
    setConfig((c) => {
      const next = [...c.homeFiles];
      next[i] = { ...next[i], ...p };
      return { ...c, homeFiles: next };
    });
  const remove = (i: number) =>
    setConfig((c) => ({ ...c, homeFiles: c.homeFiles.filter((_, j) => j !== i) }));
  const add = () =>
    setConfig((c) => ({ ...c, homeFiles: [...c.homeFiles, { path: "", content: "" }] }));

  return (
    <div className="space-y-4">
      <p className="text-xs text-sbx-muted">
        Copied into <code className="text-sbx-text">/home/agent/</code>. Use relative paths (no leading /).
      </p>
      {files.map((f, i) => (
        <div key={i} className="rounded-lg border border-sbx-border bg-sbx-panel2 p-3 space-y-2">
          <div className="flex gap-2">
            <input
              className="input font-mono"
              value={f.path}
              placeholder=".config/tool/config.toml"
              onChange={(e) => update(i, { path: e.target.value })}
            />
            <button className="btn-ghost btn-sm shrink-0" onClick={() => remove(i)}>
              ✕
            </button>
          </div>
          <TextArea
            value={f.content}
            onChange={(content) => update(i, { content })}
            placeholder="file contents…"
            rows={3}
          />
        </div>
      ))}
      <button type="button" className="btn-ghost btn-sm" onClick={add}>
        + Add file
      </button>
    </div>
  );
}
