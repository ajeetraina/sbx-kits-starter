/**
 * Docker Sandboxes (sbx) kit — schema v3 model for the Initializr.
 *
 * `KitConfig` is the single form model. It is a SUPERSET of the v3 descriptor
 * (`my-kit.yaml`): the descriptor fields plus the "install recipe" fields that
 * drive the companion `my-kit.dockerfile`. Everything downstream — the
 * descriptor YAML, the dockerfile, the agent-context file, the share link — is a
 * PURE function of this object, so a given config always produces the same kit.
 *
 * The authoritative grammar is docker/sandbox-kit-spec (docs/spec/SPEC-v3.md);
 * this mirrors the shape of the starter's own my-kit.yaml / my-kit.dockerfile.
 */

export type KitKind = "mixin" | "workload";

/** How the tool is installed — each maps to a dockerfile stanza + default hosts. */
export type InstallMethod = "python" | "node" | "go" | "binary";

export interface EnvVar {
  key: string;
  value: string;
}

/** A home file injected into the overlay under files/home/. */
export interface HomeFile {
  /** Path relative to /home/agent (e.g. ".config/tool/config.toml"). */
  path: string;
  content: string;
}

export interface CredentialInject {
  domain: string;
  /** "" means leave it to the descriptor default (bearer). */
  scheme: "bearer" | "basic" | "";
}

export interface CredentialConfig {
  service: string;
  description: string;
  /** Environment variable the key is exposed as (apiKey.name). */
  envName: string;
  optional: boolean;
  inject: CredentialInject[];
}

export interface KitConfig {
  kind: KitKind;
  /** Filename stem AND kit name — my-kit.yaml/my-kit.dockerfile, provides my-kit@... */
  stem: string;
  displayName: string;
  description: string;
  sourceUrl: string;
  licenses: string[];

  /** The pinned `version` arg. */
  versionDefault: string;
  versionPattern: string;
  buildArg: string;

  /** Install recipe (drives the dockerfile, not the descriptor). */
  install: {
    method: InstallMethod;
    /** PyPI name / npm name / Go module path. Unused for `binary`. */
    package: string;
    /** Launcher verified at build and placed on PATH. */
    cli: string;
    /** `binary` only: release URL, may interpolate ${VERSION}. */
    binaryUrl: string;
  };

  env: EnvVar[];
  homeFiles: HomeFile[];

  /** workload-only. */
  baseImage: string;
  /** workload-only: argv string (space-split, or a JSON array). */
  entrypoint: string;

  /** Capabilities. */
  requires: string[];
  net: { install: string[]; runtime: string[] };
  agentContext: { enabled: boolean; body: string };
  credentials: CredentialConfig[];
}

export const NAME_PATTERN = /^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$/;
export const DEFAULT_VERSION_PATTERN = "^[0-9]+\\.[0-9]+\\.[0-9]+$";
export const DEFAULT_BUILD_ARG = "PKG_VERSION";

/** Default install-phase hosts reached by each install method's build. */
export const METHOD_NETWORK: Record<InstallMethod, string[]> = {
  python: [
    "pypi.org",
    "files.pythonhosted.org",
    "astral.sh",
    "github.com",
    "objects.githubusercontent.com",
  ],
  node: ["registry.npmjs.org"],
  go: ["proxy.golang.org", "sum.golang.org", "github.com"],
  binary: ["github.com", "objects.githubusercontent.com"],
};

export const METHOD_LABELS: Record<InstallMethod, string> = {
  python: "Python (uv / pip)",
  node: "Node (npm)",
  go: "Go (go install)",
  binary: "Binary (curl)",
};

/** One-line, plain-language explanation of each install method. */
export const METHOD_HELP: Record<InstallMethod, string> = {
  python: "For tools published on PyPI. Installed into its own environment with uv, so it doesn't depend on the agent's Python.",
  node: "For tools published on npm. Installed globally with npm.",
  go: "For Go tools. Built from source with go install at the pinned version.",
  binary: "For a prebuilt executable, such as a GitHub release asset. Downloaded with curl.",
};

export function emptyConfig(kind: KitKind = "mixin"): KitConfig {
  return {
    kind,
    stem: "my-kit",
    displayName: "My Kit",
    description: "",
    sourceUrl: "",
    licenses: ["Apache-2.0"],
    versionDefault: "1.0.0",
    versionPattern: DEFAULT_VERSION_PATTERN,
    buildArg: DEFAULT_BUILD_ARG,
    install: {
      method: "python",
      package: "",
      cli: "",
      binaryUrl: "",
    },
    env: [],
    homeFiles: [],
    baseImage: "docker.io/library/debian:trixie-slim",
    entrypoint: "",
    requires: [],
    net: { install: [...METHOD_NETWORK.python], runtime: [] },
    agentContext: { enabled: true, body: "" },
    credentials: [],
  };
}

/* ------------------------------------------------------------------ *
 * Validation
 * ------------------------------------------------------------------ */

export type Severity = "error" | "warning";

export interface Issue {
  severity: Severity;
  path: string;
  message: string;
}

export function validateConfig(c: KitConfig): Issue[] {
  const issues: Issue[] = [];
  const err = (path: string, message: string) =>
    issues.push({ severity: "error", path, message });
  const warn = (path: string, message: string) =>
    issues.push({ severity: "warning", path, message });

  if (!c.stem) {
    err("name", "Kit name is required.");
  } else if (!NAME_PATTERN.test(c.stem)) {
    err(
      "name",
      "Kit name must be lowercase alphanumeric with hyphens (1–64 chars), e.g. my-kit.",
    );
  }

  if (!c.description) warn("description", "A description helps users pick your kit.");

  // Licenses: no duplicates.
  const seen = new Set<string>();
  for (const l of c.licenses) {
    if (!l) continue;
    if (seen.has(l)) err("licenses", `Duplicate license "${l}".`);
    seen.add(l);
  }

  // Version arg.
  let patternOk = true;
  if (c.versionPattern) {
    try {
      new RegExp(c.versionPattern);
    } catch {
      patternOk = false;
      err("version.pattern", "Version pattern is not a valid regular expression.");
    }
  }
  if (!c.versionDefault) {
    err("version.default", "A default version is required.");
  } else if (patternOk && c.versionPattern) {
    if (!new RegExp(c.versionPattern).test(c.versionDefault))
      err(
        "version.default",
        `Default "${c.versionDefault}" does not match the version pattern.`,
      );
  }

  // Install recipe.
  const m = c.install.method;
  if (m === "binary") {
    if (!c.install.binaryUrl.trim())
      err("install.binaryUrl", "A download URL is required for the binary method.");
    if (!c.install.cli.trim())
      warn("install.cli", "A CLI name is needed to place the binary on PATH.");
  } else {
    if (!c.install.package.trim())
      err(
        "install.package",
        m === "go" ? "A Go module path is required." : "A package name is required.",
      );
    if (!c.install.cli.trim())
      warn("install.cli", "A CLI name is needed to verify the pinned version.");
  }

  // Env var names.
  for (const v of c.env) {
    if (v.key && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(v.key))
      err("env", `"${v.key}" is not a valid environment variable name.`);
  }

  // Home files.
  c.homeFiles.forEach((f, i) => {
    if (!f.path.trim()) err(`homeFiles[${i}]`, "File path is required.");
    else if (f.path.startsWith("/"))
      err(`homeFiles[${i}]`, "Path must be relative to /home/agent (no leading /).");
  });

  // Workload.
  if (c.kind === "workload" && !c.baseImage.trim())
    err("baseImage", "A workload kit needs a base image.");

  // Credentials: inject domains must appear in a network phase.
  const allHosts = new Set(
    [...c.net.install, ...c.net.runtime].map((h) => h.trim()).filter(Boolean),
  );
  c.credentials.forEach((cr, i) => {
    if (!cr.service.trim()) err(`credentials[${i}]`, "Credential service is required.");
    if (!cr.envName.trim())
      err(`credentials[${i}].envName`, "Environment variable name is required.");
    cr.inject.forEach((inj, j) => {
      if (!inj.domain.trim())
        err(`credentials[${i}].inject[${j}]`, "Inject domain is required.");
      else if (!allHosts.has(inj.domain.trim()))
        warn(
          `credentials[${i}].inject[${j}]`,
          `Domain "${inj.domain}" should also appear in a network-policy phase (install or runtime).`,
        );
    });
  });

  return issues;
}
