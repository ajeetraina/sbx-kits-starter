"use client";

import React from "react";
import { Field, TextInput, TextArea, StringList, Toggle } from "./ui";
import type { KitConfig, CredentialConfig } from "@/lib/schema-v3";

/** The Spring "dependencies" analogue: toggleable capability cards. */
export function CapabilityPicker({
  config,
  setConfig,
}: {
  config: KitConfig;
  setConfig: React.Dispatch<React.SetStateAction<KitConfig>>;
}) {
  const [q, setQ] = React.useState("");
  const patch = (p: Partial<KitConfig>) => setConfig((c) => ({ ...c, ...p }));

  const cards: {
    key: string;
    title: string;
    desc: string;
    tags: string;
    node: React.ReactNode;
  }[] = [
    {
      key: "network",
      title: "Network policy",
      desc: "Sandboxes block the internet by default. List the hosts your build needs to download from, and the hosts your tool calls at runtime.",
      tags: "network allow hosts domains",
      node: (
        <div className="space-y-3">
          <Field label="Install phase" hint="hosts the build may reach" help="Prefilled from the install method. Add any extra download hosts.">
            <StringList
              values={config.net.install}
              onChange={(install) => setConfig((c) => ({ ...c, net: { ...c.net, install } }))}
              placeholder="pypi.org"
            />
          </Field>
          <Field label="Runtime phase" hint="hosts the running agent may reach">
            <StringList
              values={config.net.runtime}
              onChange={(runtime) => setConfig((c) => ({ ...c, net: { ...c.net, runtime } }))}
              placeholder="api.example.com"
            />
          </Field>
        </div>
      ),
    },
    {
      key: "agent-context",
      title: "Agent context",
      desc: "Markdown the agent reads at startup, so it knows your tool exists and how to use it. Recommended for mixins.",
      tags: "agent context instructions markdown",
      node: (
        <div className="space-y-3">
          <Toggle
            checked={config.agentContext.enabled}
            onChange={(enabled) =>
              setConfig((c) => ({ ...c, agentContext: { ...c.agentContext, enabled } }))
            }
            label={`Emit ${config.stem || "my-kit"}-context.md`}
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
      ),
    },
    {
      key: "credentials",
      title: "Credentials",
      desc: "API keys the sandbox proxy adds to requests for you. The secret never enters the sandbox. Skip this if your tool needs no keys.",
      tags: "credential api key secret inject bearer",
      node: <CredentialEditor config={config} setConfig={setConfig} />,
    },
    {
      key: "files",
      title: "Injected files",
      desc: "Config files placed in the agent's home directory, such as a default settings file for your tool. Usually not needed.",
      tags: "files home inject content",
      node: <FileEditor config={config} setConfig={setConfig} />,
    },
    {
      key: "requires",
      title: "Requires",
      desc: "What must already exist in the base sandbox for this kit to work. Leave empty unless you're sure: every requirement narrows where the kit can run.",
      tags: "requires precondition base dependency",
      node: (
        <Field label="Required provides" hint="hard preconditions on the base — usually empty">
          <StringList
            values={config.requires}
            onChange={(requires) => patch({ requires })}
            placeholder="python@3"
          />
        </Field>
      ),
    },
  ];

  const filtered = q
    ? cards.filter((c) =>
        (c.title + " " + c.tags).toLowerCase().includes(q.toLowerCase()),
      )
    : cards;

  return (
    <div className="space-y-4">
      <input
        className="input"
        value={q}
        placeholder="Filter capabilities…"
        onChange={(e) => setQ(e.target.value)}
      />
      <p className="help mt-0 px-1">
        Optional extras your kit can declare. The defaults are filled in for you; change only
        what your tool needs.
      </p>
      {filtered.map((card) => (
        <section key={card.key} className="panel px-4 py-4">
          <div className="text-sm font-semibold text-sbx-text">{card.title}</div>
          <p className="help mb-3 mt-1">{card.desc}</p>
          {card.node}
        </section>
      ))}
      {filtered.length === 0 && (
        <p className="px-1 text-sm text-sbx-muted">No capability matches “{q}”.</p>
      )}
    </div>
  );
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
        <div key={i} className="rounded-lg border border-sbx-border bg-sbx-panel2/60 p-3 space-y-3">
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
        Copied into <code className="text-sbx-text">/home/agent/</code>. Paths are relative (no leading /).
      </p>
      {files.map((f, i) => (
        <div key={i} className="rounded-lg border border-sbx-border bg-sbx-panel2/60 p-3 space-y-2">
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
