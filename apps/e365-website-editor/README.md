# 365 Evergreen SWA content editor

React + TypeScript + Vite starter for browsing a Power Automate-generated draft index and editing Azure Blob content directly.

## What changed in this revision

- The home route reads `contentdrafts/index.json` directly from Azure Blob Storage.
- The index is validated as schema version 1 and accepts `postCount` as either a string or number.
- Leading-zero post IDs remain strings.
- Drafts can be searched by title, slug, ID, status, or category and filtered by category.
- Each index row links to `/edit/{postId}`.
- The editor reads and writes `contentdrafts/{postId}/post.json` with ETag / `If-Match` conflict protection.
- The editor does **not** update the index. Power Automate remains its owner.

## Storage layout

```text
https://e365webstorage.blob.core.windows.net/
├── contentdrafts/
│   ├── index.json
│   └── {postId}/
│       └── post.json
└── media/
    └── {postId}/
        └── {filename}
```

`media/{postId}/{filename}` is retained as the proposed media convention; change `mediaService.ts` if the actual layout differs.

## Get started

```bash
cp .env.example .env.local
pnpm install
pnpm check
pnpm dev
```

The storage endpoint already defaults to `https://e365webstorage.blob.core.windows.net`. If the container is private, set `VITE_AZURE_DRAFTS_SAS` in `.env.local`.

> `VITE_` values are included in the browser bundle. A write SAS placed there is visible to every user. This setup is for the current direct-container development phase, not production authorization.

## Azure Blob CORS

Configure Blob service CORS for the local and deployed SWA origins:

- Methods: `GET, HEAD, PUT, OPTIONS`
- Allowed headers: `*`
- Exposed headers: `ETag, Last-Modified, x-ms-request-id`
- Suggested max age: `3600`

CORS is not access control.

## Draft index contract

The parser is in `src/types/contentIndex.ts`; retrieval is isolated in `src/services/contentIndexService.ts`. The index service uses `cache: "no-cache"` so a browser can cache but must revalidate.

The dashboard reports—but does not reject—a mismatch between `postCount` and the length of `posts`. That makes a flow-generation problem visible without hiding otherwise usable catalogue entries.

A copy of the supplied example is in `public/samples/draft-index.json`.

## Deployment with the SWA CLI

```bash
pnpm build
pnpm swa:deploy
```

`staticwebapp.config.json` supplies the SPA navigation fallback so direct links such as `/edit/00001` resolve correctly.

## Future API migration

The UI imports storage operations only through `contentIndexService.ts`, `blobService.ts`, and `mediaService.ts`. Replace those service implementations when a Cloudflare Worker or per-blob authorization service is introduced; routes and components can remain unchanged.
