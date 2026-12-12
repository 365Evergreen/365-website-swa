# Repository instructions

## Commands

Run commands from the repository root. This is a single-package React + TypeScript + Vite application using pnpm; use the Node requirement and package-manager version in `package.json` (Node >=22).

| Task | Command |
| --- | --- |
| Install dependencies | `pnpm install` |
| Start Vite | `pnpm dev` |
| Type-check | `pnpm typecheck` |
| Run all unit tests | `pnpm test` |
| Run one test file | `pnpm test src/services/contentIndexService.test.ts` |
| Run one named test | `pnpm test src/services/contentIndexService.test.ts -t "reports a missing index clearly"` |
| Watch tests | `pnpm test:watch` |
| Build production assets | `pnpm build` |
| Run the combined checks | `pnpm check` |
| Preview the production build | `pnpm preview` |
| Start the SWA emulator with Vite | `pnpm swa:start` |
| Build and deploy with the SWA CLI | `pnpm swa:deploy` |

`pnpm check` runs type-checking, tests, and the production build. There is no separate lint script. Vitest uses the Node environment and restores mocks in `vitest.config.ts`; tests are colocated `*.test.ts` files. Service tests inject a `StorageConfig`, stub `fetch` with `vi.stubGlobal`, and clean up with `vi.unstubAllGlobals`.

## Application architecture

- The active entry path is `src/main.tsx` -> `src/App.tsx`. `App` owns `BrowserRouter`: `/` displays the draft catalogue, `/edit/:postId` edits one draft, and unknown routes redirect home. `src/layouts/AppShell.tsx` hides the catalogue header on editor routes.
- The catalogue calls `getDraftIndex` in `src/services/contentIndexService.ts`, then searches, filters, and sorts the validated index in memory. Power Automate owns this index; saving a post must not regenerate or write it.
- `src/pages/EditPost/EditPost.tsx` owns loading, the full post object, ETags, saved snapshots, uploads, and save errors. `EditorWorkspace.tsx` composes the Tiptap canvas, block inserter, settings drawer, formatting controls, and read-only preview. Drawer changes are local until Save draft.
- Active persistence uses browser `fetch` against the same-origin drafts API (`/api/*`, an SWA managed function in `api/`) through `src/services/`, configured by `src/config/api.ts`. Keep API access behind these services so a later implementation change does not require rewriting the UI.
- `src/lib/contentApi.ts` and `components/RichTextEditor/DraftEditor.tsx` retain a separate slug-based `/api/v1` implementation, but are not the routed editor. Trace imports from `App.tsx` before choosing which implementation to change.
- Feature components and pages use colocated CSS modules and local `types.ts` files where needed. `main.tsx` imports `src/index.css`; `src/styles.css` is not the active global stylesheet.

## Storage and content contracts

Drafts live in SharePoint document libraries behind the drafts API (`api/`, Graph `Sites.Selected` app-only). One or more **content sources** map `{library name} + root folder` to a catalogue; admins manage them from `/admin/sources`, and the list is stored as JSON at `siteconfig/content-sources.json` on the site (seeded from `GRAPH_DRIVE_NAME`/`GRAPH_ROOT_PATH` until first saved). Per source, the current defaults are:

```text
{library}/{rootPath}/index.json
{library}/{rootPath}/{postId}/post.json
{library}/{rootPath}/{postId}/{filename}
```

Media is stored in the same folder as the post it belongs to, not under a `media/` prefix. Use `src/config/api.ts`, `src/services/blobService.ts`, and their callers as the implementation reference.

- IDs are immutable strings, including leading zeros such as `"00001"`. Route identity, payload `postId`, and blob identity must agree; slugs are editable metadata, not storage keys.
- `src/types/contentIndex.ts` validates schema version 1 with Zod. `postCount` accepts a nonnegative integer or digit string and becomes a number. A count mismatch is displayed as a warning without rejecting usable posts. Index and draft reads use `cache: "no-cache"`.
- Draft reads require an exposed `ETag`. Saves send `If-Match`, retain the returned ETag, and surface HTTP 412 as a conflict requiring reload. Do not retry with an unconditional overwrite.
- `PostContent` allows additional metadata via its index signature. Preserve unknown fields when editing and saving. The case-sensitive `Blocks` field is an array of Tiptap/ProseMirror node objects, never a JSON string or a `doc` wrapper. `contentBlocks.ts` normalizes older documents on load; only the editor wraps arrays in an internal `doc`.
- `preparePostForSave` requires a nonblank title and generates a normalized slug only when the slug is blank. Setting status to `Published` changes metadata only; it does not copy content to another container.
- Cover uploads return a filename that is stored in `featuredImage`; saving the draft persists that association. Preview supports a stored filename or an absolute HTTPS cover URL.
- Reuse `storageUrl.ts` for segment validation and API-path encoding. API services use `BlobRequestError` and `describeHttpFailure` for HTTP failures.
- The service file is currently named `BlobService.ts`, while editor imports use `blobService`. Account for this existing casing discrepancy when working on imports or cross-platform builds.

## Editor conventions

- `useContentEditor` uses the shared `TiptapEditor/extensions.ts` registry for editing and preview. External value synchronization uses `setContent(..., { emitUpdate: false })` to avoid change loops. `TiptapEditor/BlockFocus.ts` inserts blocks beside the selection within the nearest column, or at the top level otherwise; explicit append targets the document end. The floating toolbar moves, duplicates, deletes, and aligns complete top-level blocks.
- Adding a block requires coordinated updates to `BlockDrawer/types.ts`, the catalogue/factories in `BlockDrawer/blocks.ts`, custom nodes in `RichTextEditor/blockExtensions.ts` when needed, and editor styling. Keep persisted node names and attributes compatible with existing `Blocks` documents.
- Media block factories require credential-free HTTPS URLs and accessible descriptions; YouTube/Vimeo links become embed URLs. The node renderer validates URLs again and sandboxes iframes. Preserve both validation layers.
- At widths up to 1099px, drawers become mutually exclusive overlays and the writing canvas becomes inert while one is open. Preserve Escape handling and focus restoration to the triggering control.
- `.npmrc` saves exact versions and enforces strict peers. Keep React and React DOM aligned, and keep `@tiptap/*` additions aligned with the existing Tiptap release. pnpm overrides for `@tiptap/core` and `@tiptap/pm` live in `pnpm-workspace.yaml`, not `package.json`. See `docs/dependency-decisions.md` for rationale; use the current manifest and lockfile for actual versions.

## Azure Static Web Apps development

- Copy `.env.example` to `.env.local` for local API settings. `VITE_API_BASE_URL` is the only build-time variable; the default `/api` points at the SWA managed function.
- Vite reads these values at build time. Changing SWA application settings alone does not rewrite an already deployed bundle; supply the intended values when building.
- `swa-cli.config.json` defines the root app, `dist` output, and Vite development URL `http://localhost:5173`. `pnpm swa:deploy` already builds before deploying `dist`. Deployment authentication belongs outside source control.
- There are two differing `staticwebapp.config.json` files: one at the root and one under `public`. Vite copies the public file into `dist`, which is what the deployment script uploads. For routing or security-header changes, deliberately reconcile the copies and inspect the emitted `dist/staticwebapp.config.json`; editing only the root file does not change Vite's copied configuration.
- Preserve SPA fallback to `/index.html` so direct navigation to `/edit/00001` works, and preserve asset exclusions. Review deployed CSP alongside media/embed features; the root config contains a CSP while the public copy currently does not.
- `staticwebapp.config.json` route rules require the `authenticated` role on `/api/*` only; pages are currently open (temporary while testing — restore a `/*` authenticated rule before production). SWA Easy Auth (single-tenant Entra) signs users in via the header menu. The function independently validates the `x-ms-client-principal` header on each call, and requires the `admin` role for `/api/sources/{key}` writes. There is no CORS configuration: the browser only talks same-origin.
- `docs/ui/Editor/` contains the block-inserter/settings design references. Preserve the separation between saving draft metadata and any future publishing workflow.
