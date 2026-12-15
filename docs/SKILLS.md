# ALFRED Skills Engine

The Skills Engine is the capability catalogue and connector contract for Alfred. It is intentionally separate from the model provider: Claude, another model, or a future hosted orchestrator may request a skill, but only a trusted adapter can execute it.

## Compatibility strategy

Alfred is designed to integrate through documented standards rather than claiming support for every proprietary device or app:

- **MCP** for tool servers and AI-oriented integrations.
- **REST and OpenAPI** for documented HTTP APIs.
- **OAuth 2.0 / OpenID Connect** for delegated account access.
- **Webhooks** for event delivery from external services.
- **Browser adapter** for user-authorized browser tasks.
- **Device Companion** for capabilities that require a paired computer or mobile app, such as opening local programs and accessing local files.

A connector is compatible when its vendor exposes one of these interfaces, or when a reviewed adapter exists. Proprietary devices without an API, local network protocol, or supported companion integration cannot be promised universal compatibility.

## Current foundation

`bridge/skills.mjs` contains a declarative catalogue, connector type list, readiness resolver and metadata validator. It does not execute commands or connect to services yet. Every skill starts disabled. Readiness requires explicit enablement, prerequisites and a live trusted adapter.

## Permission model

- File access is limited to user-selected folders and is never inferred from a filename.
- Camera and microphone access must be granted by the operating system/browser and shown as active to the user.
- Device control and smart-home actions require per-action confirmation.
- OAuth tokens and API keys belong in a server-side encrypted credential store, never in the browser bundle or skill metadata.
- External connector definitions must not carry arbitrary code, shell commands, credentials or unrestricted URLs.
- Skills should expose the minimum scopes and tools required for their task.

## Planned implementation order

1. Skill catalogue and permission contracts (this foundation).
2. Skills panel and server-side status endpoint.
3. File and code analysis through explicit user-selected folders/uploads.
4. Web search and browser adapter.
5. Image generation adapter.
6. Vision and hand-gesture skills.
7. Device Companion for local computer/mobile actions.
8. OAuth-based cloud and smart-home connectors.

The hosted web application and local-device capabilities are separate trust zones. Vercel can host the web app and server-side orchestration, but it cannot directly open programs or read arbitrary files on a user's computer. Those require a paired, authenticated Device Companion.

## Read-only workspace explorer (implemented)

The local bridge exposes three read-only endpoints:

- `GET /workspace/roots` — lists configured roots by opaque ID, never by absolute path.
- `GET /workspace/list?root=workspace&path=` — lists one directory.
- `GET /workspace/read?root=workspace&path=src/index.ts` — reads an allowed text file.

The default root is `JARVIS_WORKSPACE` (by default `~/.jarvis/workspace`). To expose an existing project, explicitly authorize its directory in the local, ignored `.env.local` file:

```dotenv
JARVIS_SKILLS_ROOTS=C:\\Users\\YourName\\Projects\\MyProject
JARVIS_FILE_ROOTS=C:\\Users\\YourName\\Projects\\MyProject
```

Use the same folder for both variables: the first enables the read-only explorer UI; the second lets the Claude Agent SDK file tools inspect that folder. Separate multiple folders with commas. Do not authorize your whole home directory or folders containing credentials.

The explorer omits hidden files, common dependency/build folders and secret filenames; it only reads an allowlist of text/code extensions and files up to 1 MB. It rejects traversal and symlinks that escape an authorized root. This initial interface is read-only: it cannot edit, delete, execute, or upload files.
