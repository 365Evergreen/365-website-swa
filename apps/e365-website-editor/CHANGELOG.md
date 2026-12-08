# Changelog

## 0.2.0

- Added schema-versioned draft index parsing and normalization.
- Added direct retrieval of `contentdrafts/index.json`.
- Added searchable, category-filtered draft dashboard.
- Changed editing and draft storage identity from slug to permanent `postId`.
- Added `contentdrafts/{postId}/post.json` reads and ETag-protected writes.
- Kept index generation outside React; Power Automate remains authoritative.
- Added index, URL, path validation, and failure-mode tests.
