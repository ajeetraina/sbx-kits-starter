/**
 * Quick-start presets that prefill a KitConfig, modeled on the reference kits.
 * These are the Initializr's "start from" chips — pure data, no AI.
 */

import { emptyConfig, METHOD_NETWORK, type KitConfig } from "./schema-v3";

export interface Preset {
  id: string;
  label: string;
  blurb: string;
  build: () => KitConfig;
}

export const presets: Preset[] = [
  {
    id: "blank-mixin",
    label: "Blank mixin",
    blurb: "An overlay that adds a tool to any base agent. Python install by default.",
    build: () => emptyConfig("mixin"),
  },
  {
    id: "local-dmr",
    label: "Local model (DMR)",
    blurb: "A Python library pre-wired to a local Docker Model Runner — no cloud keys. Like the mem0 kit.",
    build: () => ({
      ...emptyConfig("mixin"),
      stem: "my-tool",
      displayName: "My Tool (Docker Model Runner)",
      description:
        "Adds a library to an agent, pre-wired to a local Docker Model Runner for the LLM and embedder — no cloud credentials, no external services.",
      install: { method: "python", package: "", cli: "", binaryUrl: "" },
      net: {
        install: [...METHOD_NETWORK.python],
        runtime: ["host.docker.internal:12434"],
      },
      env: [
        { key: "OPENAI_BASE_URL", value: "http://host.docker.internal:12434/engines/v1" },
        { key: "OPENAI_API_KEY", value: "dmr" },
        { key: "NO_PROXY", value: "localhost,127.0.0.1,host.docker.internal" },
      ],
      agentContext: {
        enabled: true,
        body:
          "## Local model\n\nThe library is installed and pre-wired to a local Docker Model Runner (OpenAI-compatible endpoint at `$OPENAI_BASE_URL`), so it works with no cloud keys.\n",
      },
    }),
  },
  {
    id: "host-router",
    label: "Host gateway (LiteLLM)",
    blurb: "Point the agent at an OpenAI-compatible gateway on the host. Like the litellm kit.",
    build: () => ({
      ...emptyConfig("mixin"),
      stem: "litellm",
      displayName: "LiteLLM Gateway (host router)",
      description:
        "Points the agent at a LiteLLM proxy on host.docker.internal:4000 — one OpenAI-compatible endpoint with routing, fallbacks, and spend tracking. The sandbox holds only a virtual key.",
      install: { method: "python", package: "", cli: "", binaryUrl: "" },
      net: { install: [...METHOD_NETWORK.python], runtime: ["host.docker.internal:4000"] },
      env: [
        { key: "OPENAI_BASE_URL", value: "http://host.docker.internal:4000/v1" },
        { key: "OPENAI_API_KEY", value: "sk-sandbox-litellm" },
        { key: "NO_PROXY", value: "localhost,127.0.0.1,host.docker.internal" },
      ],
      agentContext: {
        enabled: true,
        body:
          "## Host gateway\n\nAn OpenAI-compatible gateway runs on the host and is reachable at `$OPENAI_BASE_URL`. Authenticate with `$OPENAI_API_KEY` (a virtual key). Do NOT start or manage the gateway from inside the sandbox — it runs on the host.\n",
      },
    }),
  },
  {
    id: "cloud-api",
    label: "Cloud API + credentials",
    blurb: "A SaaS product whose API key is injected only for its own domain.",
    build: () => ({
      ...emptyConfig("mixin"),
      stem: "my-service",
      displayName: "My Service",
      description:
        "Adds the service SDK to an agent and injects its API key only for the service's own domain.",
      install: { method: "python", package: "", cli: "", binaryUrl: "" },
      net: { install: [...METHOD_NETWORK.python], runtime: ["api.example.com"] },
      credentials: [
        {
          service: "my-service",
          description: "API key for the service",
          envName: "MY_SERVICE_API_KEY",
          optional: true,
          inject: [{ domain: "api.example.com", scheme: "bearer" }],
        },
      ],
      agentContext: {
        enabled: true,
        body:
          "## My Service\n\nThe SDK is installed. The API key is injected automatically for requests to `api.example.com` — you do not need to handle it directly.\n",
      },
    }),
  },
  {
    id: "blank-workload",
    label: "Blank workload",
    blurb: "A full workload kit that owns its base image and agent entrypoint.",
    build: () => ({
      ...emptyConfig("workload"),
      stem: "my-sandbox",
      displayName: "My Sandbox",
      description: "A custom workload base with a toolchain preinstalled.",
    }),
  },
];
