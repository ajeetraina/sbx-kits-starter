# sbx kit starter

A minimal starter template for authoring a **Docker Sandbox (sbx) kit** (schema
**v3**, the current descriptor) for your product, the same shape as the examples
in [docker/sandbox-kit-spec](https://github.com/docker/sandbox-kit-spec/tree/main/examples).

Use it as a **template** ("Use this template" on GitHub, or just copy the files),
edit `my-kit.yaml` / `my-kit.dockerfile`, and publish.

## What's an sbx kit?

A kit is **one OCI image**. Its layers are the content; a manifest annotation
carries the **descriptor** describing what the kit offers, the typed
capabilities it requests from the host, and what it needs from other kits. There
are two kinds:

- **`kind: mixin`**: an overlay that adds a tool, env vars, network access,
  credentials, and agent instructions onto *any* workload. This starter is a
  mixin (most products want this).
- **`kind: workload`**: owns the whole root filesystem and the agent entrypoint.

## v3 at a glance (what changed from v2)

v2 was a single `spec.yaml` whose `setup.install` steps the engine ran. v3
splits into two files, found as a **companion pair by filename stem**:

| | file |
|---|---|
| **descriptor** — what the kit offers + typed capability requests | `my-kit.yaml` |
| **content recipe** — the install, as an ordinary OCI build | `my-kit.dockerfile` |

Other moves: `permissions.network` → a **phase-scoped** `network-policy@1`
capability (`install:` vs `runtime:`); `environment` → `ENV` in the dockerfile;
`agentInstructions` → an `agent-context@1` capability; `credentials` →
`credential@1`. Publishing is now just `docker buildx build --push` — there is
no `sbx kit push`.

## What's in here

```
my-kit.yaml                   # the descriptor (schema v3); edit this
my-kit.dockerfile             # the content recipe (the install); edit this
my-kit-context.md             # instructions merged into the agent's context
files/
  home/                       # optional content; COPY it in the dockerfile
scripts/
  push-kit.sh                 # publish via `docker buildx build --push`
.github/workflows/
  publish.yml                 # publish the kit automatically on a v* tag
  ci.yml                      # type-check and build the Initializr on push/PR
  deploy.yml                  # dormant Vercel deploy for the Initializr
README.md                     # this file
PUBLISHING.md                 # the two ways to publish a kit
```

The kit **name is the filename stem** (`my-kit`). To rename the kit, rename all
three `my-kit.*` files together.

## Get started

1. **Edit `my-kit.yaml`**: set `displayName`, `description`, `sourceUrl`, the
   `version` arg, `provides`, and the `capabilities` block — the
   `network-policy` allow-lists (least privilege, per phase), and the optional
   `credential` block. Inline comments explain each field. The authoritative
   reference is
   [SPEC-v3.md](https://github.com/docker/sandbox-kit-spec/blob/main/docs/spec/SPEC-v3.md).

2. **Edit `my-kit.dockerfile`**: replace `<your-package>` / `<your-cli>` with
   what you install. It stages everything under `/out` and copies it into
   `scratch` so the overlay lands on any base.

3. **Add injected content** (optional) under `files/home/`, then uncomment the
   `COPY files/home/ ...` block in the dockerfile.

4. **Validate, build, and run locally** (requires
   [`docker buildx`](https://docs.docker.com/ai/sandboxes/install/), the
   [sbx CLI](https://github.com/docker/sbx-releases), and `kit-tck`):

   ```sh
   # build and validate the kit without exporting it. This also builds the
   # content, so it fails until you replace the <your-package> / <your-cli>
   # placeholders in my-kit.dockerfile with a real package.
   docker buildx build . -f my-kit.yaml --output type=cacheonly

   # build, exporting an OCI layout kit-tck can judge without a registry
   docker buildx build . -f my-kit.yaml -t my-kit:1.0.0 \
     --output type=oci,dest=/tmp/my-kit-layout,tar=false
   kit-tck validate --layout /tmp/my-kit-layout 1.0.0

   # compose the mixin onto a workload and run the tool
   sbx run <workload> --kit ./ --name probe .
   sbx exec probe <your-cli> --version
   ```

5. **Publish it:**

   ```sh
   docker login                                   # Docker Hub (or your registry)
   ./scripts/push-kit.sh <your-docker-hub-user> 1.0.0   # -> docker.io/<user>/my-kit:1.0.0
   ```

   Or push a tag (`git tag v1.0.0 && git push --tags`) to publish via
   `.github/workflows/publish.yml`; set the `DOCKERHUB_USERNAME` /
   `DOCKERHUB_TOKEN` repo secrets first.

   Consumers reference the published kit **by digest**, not by tag:

   ```sh
   sbx kit inspect docker.io/<user>/my-kit:1.0.0     # prints the sha256 digest
   sbx run <workload> --kit oci://docker.io/<user>/my-kit@sha256:<digest> .
   ```

See [PUBLISHING.md](./PUBLISHING.md) for the full picture, including multi-arch
and signing.

## Build kits using Skills

If you use an AI coding agent (Claude Code, etc.), you can author a v3 kit
conversationally with the
[**`create-kit-v3`**](https://github.com/docker/sandbox-kit-spec/tree/main/skills/create-kit-v3)
skill published alongside the spec. The skill knows the v3 descriptor schema, the workload-vs-mixin decision,
the capability grammar, and the build/run/conformance loop — so instead of
editing the files by hand you describe the tool you want to package and let the
agent drive.

1. **Clone the v3 spec repo** (it carries the skill):

   ```sh
   git clone https://github.com/docker/sandbox-kit-spec.git
   cd sandbox-kit-spec
   ```

2. **Install the skill** into your agent with the `sbx` CLI:

   ```sh
   sbx skills add docker/sandbox-kit-spec --skill create-kit-v3
   ```

3. **Ask your agent to build a kit.** With the skill installed, prompt it with
   what you want to package, e.g. *"create a mixin kit that installs the
   `ripgrep` CLI"*. The skill walks the agent through choosing workload or
   mixin, writing the descriptor and its content recipe, declaring the
   capabilities it needs, pinning the tool version, and verifying the result
   with `docker buildx`, `sbx`, and `kit-tck`.

This is the fastest path when you'd rather describe the kit than fill in the
`my-kit.*` files yourself — the same v3 artifacts come out the other end, ready
to publish with the steps above.

## Bundled Kit Initializr (generates v3)

This repo also ships a small Next.js **Kit Initializr** (`app/`, `components/`,
`lib/`) — a start.spring.io for sbx kits. Pick a kind (mixin or workload), an
install method (Python / Node / Go / binary), and the capabilities the kit needs
(network policy, agent context, credentials, injected files), then **Generate**
to download a ready-to-build **v3** kit: `<name>.yaml`, `<name>.dockerfile`,
`<name>-context.md`, `files/`, `scripts/push-kit.sh`, and the publish workflow.

Prefer to let an AI agent do it? The **Build with an AI agent** tab gives you
the commands to install the `create-kit-v3` skill into Claude Code or OpenAI
Codex (or a prompt that points any other agent at the skill), plus a ready-made
prompt, optionally filled in from the form. The page itself still calls no AI.

It is **purely deterministic** — no API key, no network calls. The whole form
state is encoded into the **Share** link, so a URL reproduces the exact kit.
**Explore** previews every generated file before you download. Run it with:

```sh
npm install
npm run dev                  # http://localhost:3000
```
