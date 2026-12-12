# Changelog

## 0.3.0

- Replaced MSAL popup auth with SWA built-in Entra authentication; all routes require `authenticated`.
- Added SWA managed function (`api/`) as the drafts API, backed by a SharePoint document library via Graph `Sites.Selected` app-only access.
- Media files now upload into the same folder as their post instead of the `media/` prefix.
- Removed the Cloudflare drafts worker endpoint and all browser-held tokens; no SAS or storage keys exist client-side.
- API surface: `GET /api/index`, `GET|PUT /api/posts/{postId}`, `GET|PUT /api/posts/{postId}/media/{filename}`.

## 0.2.0

- Added schema-versioned draft index parsing and normalization.
- Added direct retrieval of `contentdrafts/index.json`.
- Added searchable, category-filtered draft dashboard.
- Changed editing and draft storage identity from slug to permanent `postId`.
- Added `contentdrafts/{postId}/post.json` reads and ETag-protected writes.
- Kept index generation outside React; Power Automate remains authoritative.
- Added index, URL, path validation, and failure-mode tests.
