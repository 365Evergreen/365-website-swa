# Changelog

## 0.3.0

- Replaced MSAL popup auth with SWA built-in Entra authentication; all routes require `authenticated`.
- Added SWA managed function (`api/`) as the drafts API, backed by a SharePoint document library via Graph `Sites.Selected` app-only access.
- Media files now upload into the same folder as their post instead of the `media/` prefix.
- Removed the Cloudflare drafts worker endpoint and all browser-held tokens; no SAS or storage keys exist client-side.
- API surface: `GET /api/me`, `GET /api/sources`, `PUT|DELETE /api/sources/{key}`, and source-scoped content routes `GET /api/sources/{key}/index`, `GET|PUT /api/sources/{key}/posts/{postId}`, `GET|PUT /api/sources/{key}/posts/{postId}/media/{filename}`.
- Multiple content sources (one per document library, e.g. posts, pages) managed from `/admin/sources` by site admins with the `admin` role; the source list is stored as JSON in the SharePoint site, not in app settings.

## 0.2.0

- Added schema-versioned draft index parsing and normalization.
- Added direct retrieval of `contentdrafts/index.json`.
- Added searchable, category-filtered draft dashboard.
- Changed editing and draft storage identity from slug to permanent `postId`.
- Added `contentdrafts/{postId}/post.json` reads and ETag-protected writes.
- Kept index generation outside React; Power Automate remains authoritative.
- Added index, URL, path validation, and failure-mode tests.
