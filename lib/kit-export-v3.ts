/**
 * Assemble the full set of files that make up a distributable v3 kit repository,
 * keyed by the descriptor filename stem. Returns a path→content map the client
 * zips with JSZip. Publishing in v3 is `docker buildx build --push` (there is no
 * `sbx kit push`), so the script and workflow build-and-push the descriptor.
 */

import type { KitConfig } from "./schema-v3";
import { configToDescriptorYaml } from "./kit-descriptor";
import { configToDockerfile } from "./kit-dockerfile";

export interface KitFile {
  path: string;
  content: string;
}

export function contextMarkdown(c: KitConfig): string {
  if (c.agentContext.body.trim()) return c.agentContext.body.replace(/\s*$/, "") + "\n";
  const title = c.displayName || c.stem;
  const pkg = c.install.package.trim() || c.install.cli.trim() || "the tool";
  return `## ${title}

Describe here, in the agent's voice, what is now available and how to use it:
which packages are installed (\`${pkg}\`), which endpoints or keys are pre-wired,
and any conventions the agent should follow.
`;
}

export function buildKitFiles(c: KitConfig): KitFile[] {
  const stem = c.stem || "my-kit";
  const files: KitFile[] = [];

  files.push({ path: `${stem}.yaml`, content: configToDescriptorYaml(c) });
  files.push({ path: `${stem}.dockerfile`, content: configToDockerfile(c) });

  if (c.agentContext.enabled)
    files.push({ path: `${stem}-context.md`, content: contextMarkdown(c) });

  // Injected home content.
  if (c.homeFiles.length) {
    for (const f of c.homeFiles) {
      if (f.path.trim())
        files.push({ path: `files/home/${f.path.replace(/^\/+/, "")}`, content: f.content });
    }
  } else {
    files.push({
      path: "files/home/.keep",
      content: "# Files under files/home/ are copied into /home/agent/ in the sandbox.\n",
    });
  }

  files.push({ path: ".gitignore", content: ".env\n*.log\n.DS_Store\n" });
  files.push({ path: "scripts/push-kit.sh", content: pushScript() });
  files.push({ path: ".github/workflows/publish.yml", content: workflow(stem) });
  files.push({ path: "README.md", content: readme(c) });

  return files;
}

function readme(c: KitConfig): string {
  const stem = c.stem || "my-kit";
  const title = c.displayName || stem;
  const kindLine =
    c.kind === "mixin"
      ? "This is a **mixin** — an overlay that composes onto any workload with `--kit`."
      : "This is a **workload** kit — it owns its own base image and agent entrypoint.";
  const installHosts = c.net.install.filter(Boolean);
  const runtimeHosts = c.net.runtime.filter(Boolean);

  return `# ${title}

${c.description || "_Add a description._"}

${kindLine}

## Build & run (local)

\`\`\`sh
# Build and validate the kit without exporting it.
docker buildx build . -f ${stem}.yaml --output type=cacheonly

# Build an OCI layout kit-tck can judge without a registry.
docker buildx build . -f ${stem}.yaml -t ${stem}:${c.versionDefault || "1.0.0"} \\
  --output type=oci,dest=/tmp/${stem}-layout,tar=false
kit-tck validate --layout /tmp/${stem}-layout ${c.versionDefault || "1.0.0"}
${
  c.kind === "mixin"
    ? `
# Compose the mixin onto a workload and run the tool.
sbx run <workload> --kit ./ --name probe .
sbx exec probe ${c.install.cli.trim() || "<your-cli>"} --version
`
    : `
# Run the workload directly.
sbx run --kit ./ --name probe .
`
}\`\`\`

## Publish

\`\`\`sh
docker login                                       # Docker Hub (or your registry)
./scripts/push-kit.sh <your-docker-hub-user> ${c.versionDefault || "1.0.0"}
\`\`\`

Or push a \`v*\` tag to publish via \`.github/workflows/publish.yml\` (set the
\`DOCKERHUB_USERNAME\` / \`DOCKERHUB_TOKEN\` repo secrets first). Consumers reference
the published kit **by digest**, not by tag:

\`\`\`sh
sbx kit inspect docker.io/<user>/${stem}:${c.versionDefault || "1.0.0"}   # prints the sha256 digest
sbx run <workload> --kit oci://docker.io/<user>/${stem}@sha256:<digest> .
\`\`\`

## What it does
${
  installHosts.length
    ? `\n**Network (install)** — the build may reach:\n${installHosts.map((d) => `- \`${d}\``).join("\n")}\n`
    : ""
}${
    runtimeHosts.length
      ? `\n**Network (runtime)** — the agent may reach:\n${runtimeHosts.map((d) => `- \`${d}\``).join("\n")}\n`
      : ""
  }
## Files

- \`${stem}.yaml\` — the descriptor (schema v3); edit this
- \`${stem}.dockerfile\` — the content recipe (the install)
${c.agentContext.enabled ? `- \`${stem}-context.md\` — instructions merged into the agent's context\n` : ""}- \`files/\` — content injected into the sandbox (\`home/\` → \`/home/agent/\`)
- \`scripts/push-kit.sh\` — publish via \`docker buildx build --push\`
- \`.github/workflows/publish.yml\` — publish on a \`v*\` tag

The kit **name is the filename stem** (\`${stem}\`). To rename, rename all
\`${stem}.*\` files together.

---
Generated with the sbx Kit Initializr.
`;
}

function workflow(stem: string): string {
  return `name: Publish kit

# Publishes this v3 kit when you push a version tag, e.g. \`git tag v1.0.0 && git push --tags\`.
# In v3, publishing is just \`docker buildx build --push\` — the frontend from the
# \`# syntax=docker/sandbox-kit:3\` line writes the kit annotations.

on:
  push:
    tags:
      - "v*"

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: docker/setup-qemu-action@v3
      - uses: docker/setup-buildx-action@v3

      # Publishes to Docker Hub by default using the DOCKERHUB_USERNAME /
      # DOCKERHUB_TOKEN secrets. For a different registry (e.g. ghcr.io), set the
      # repo variables REGISTRY and REGISTRY_USER.
      - name: Log in to registry
        uses: docker/login-action@v3
        with:
          registry: \${{ vars.REGISTRY || 'docker.io' }}
          username: \${{ vars.REGISTRY_USER || secrets.DOCKERHUB_USERNAME }}
          password: \${{ secrets.DOCKERHUB_TOKEN }}

      - name: Push kit
        run: |
          if [ -n "\${{ vars.REGISTRY }}" ]; then
            TARGET="\${{ vars.REGISTRY }}/\${{ vars.REGISTRY_USER }}/${stem}"
          else
            TARGET="\${{ secrets.DOCKERHUB_USERNAME }}"
          fi
          ./scripts/push-kit.sh "$TARGET" "\${GITHUB_REF_NAME#v}"
`;
}

function pushScript(): string {
  return `#!/usr/bin/env bash
# Publish this v3 kit to a container registry.
#
# In v3 there is NO \`sbx kit push\`: publishing IS the build. The syntax frontend
# writes the kit's annotations, so the thing in the registry is the kit. We just
# add --push to the same \`docker buildx build\` that builds it.
#
# Run from the kit root (the directory containing <stem>.yaml):
#
#   ./scripts/push-kit.sh <docker-hub-user>          # -> docker.io/<user>/<kit>:<version>
#   ./scripts/push-kit.sh <docker-hub-user> 1.0.0    # explicit version
#   ./scripts/push-kit.sh ghcr.io/org/<kit> 1.0.0    # full OCI ref (anything with a '/')
#
# The kit name is the descriptor filename stem; override with NAME=<kit> ...
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
KIT_DIR="$(cd "\${SCRIPT_DIR}/.." && pwd)"

if [[ -n "\${NAME:-}" ]]; then
  KIT_NAME="$NAME"
elif DESC="$(ls "\${KIT_DIR}"/*.yaml 2>/dev/null | head -1)" && [[ -n "$DESC" ]]; then
  KIT_NAME="$(basename "$DESC" .yaml)"
else
  KIT_NAME="$(basename "\${KIT_DIR}")"
fi

DESCRIPTOR="\${KIT_DIR}/\${KIT_NAME}.yaml"
[[ -f "$DESCRIPTOR" ]] || { echo "descriptor not found: \${DESCRIPTOR}" >&2; exit 1; }

TARGET="\${1:?usage: push-kit.sh <docker-hub-user | full-oci-ref> [version]}"
VERSION="\${2:-$(grep -E '^[[:space:]]*default:' "$DESCRIPTOR" | head -1 | sed -E 's/.*default:[[:space:]]*//; s/["'\\''']//g')}"
VERSION="\${VERSION:-1.0.0}"

if [[ "$TARGET" == */* ]]; then
  REF="$TARGET"
else
  REF="docker.io/\${TARGET}/\${KIT_NAME}"
fi

echo "Publishing \${KIT_NAME} -> \${REF}:\${VERSION} (and :latest)"

docker buildx build "\${KIT_DIR}" -f "\${DESCRIPTOR}" \\
  --platform linux/amd64,linux/arm64 \\
  --push \\
  -t "\${REF}:\${VERSION}" \\
  -t "\${REF}:latest" \\
  --metadata-file "/tmp/\${KIT_NAME}-push.json"

echo
echo "Pushed. Consumers reference the kit by digest, not by tag:"
echo "  sbx kit inspect \${REF}:\${VERSION}    # resolve the sha256 digest"
echo "  sbx run <workload> --kit oci://\${REF}@sha256:<digest> ."
`;
}
