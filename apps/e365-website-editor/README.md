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

All storage traffic goes through the **e365-drafts Cloudflare Worker** (`https://drafts.365evergreen.com`),
which proxies the private Azure containers. No SAS tokens or storage keys exist in the browser.

```text
https://drafts.365evergreen.com/
├── posts/index.json          → contentdrafts/posts/index.json
├── posts/{postId}/post.json  → contentdrafts/posts/{postId}/post.json
└── media/{postId}/{filename} → media/{postId}/{filename}
```

Authentication: the editor signs in with Microsoft Entra ID (MSAL popup) and sends
`Authorization: Bearer <token>` on draft reads/writes. Media **reads** are public so they
work in `<img>` tags; media **uploads** require the token. The worker verifies the token
audience/tenant and holds the storage SAS tokens server-side.

## Get started

```bash
cp .env.example .env.local
pnpm install
pnpm check
pnpm dev
```

The endpoint defaults to the drafts worker. `VITE_ENTRA_CLIENT_ID` / `VITE_ENTRA_TENANT_ID`
must be set (see `.env.example`); the app registration has SPA redirect URIs registered for
`http://localhost:5173/` and the production SWA hostname.

## CORS

CORS is configured on the worker via its `ALLOWED_ORIGINS` binding; nothing to set on Azure
Blob since the browser never talks to storage directly.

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

## Worker integration

The UI imports storage operations only through `contentIndexService.ts`, `blobService.ts`, and
`mediaService.ts`; routes and components are storage-agnostic. The worker source lives in
`apps/e365-drafts` (see its README for bindings, SAS secrets and deployment).
