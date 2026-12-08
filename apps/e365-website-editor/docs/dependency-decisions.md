# Dependency decisions

Checked **8 December 2026** against the public package listings available during scaffolding.

## Selected versions

| Package | Pinned version | Decision |
|---|---:|---|
| React / React DOM | 19.3.1 | Same exact version to prevent renderer mismatch. |
| Tiptap React / Starter Kit / Core | 3.31.4 | Same exact release line; the existing `Blocks` value is already ProseMirror/Tiptap JSON. |
| TypeScript | 6.0.2 | Matches the compiler used to inspect this scaffold. |
| Vite | 8.4.0 | Current stable Vite 8 line at the check date. |
| Vite React plugin | 6.3.0 | React Fast Refresh plugin for Vite 8. |
| SWA CLI | 2.1.0 | CLI-only deployment path; no generated GitHub Actions workflow. |
| Zod | 4.6.5 | Runtime validation of storage JSON before it enters the editor. |
| Vitest | 5.0.4 | Vite-native unit tests. |

Versions are exact rather than ranges. Run `pnpm install` to generate `pnpm-lock.yaml`, then commit it.

## Tiptap and React compatibility

Tiptap 3's React package supports modern React, and this scaffold keeps React and React DOM synchronized at 19.3.1. The more material risk is within Tiptap's own package graph: Tiptap extensions use compatible (`^`) peer ranges while the packages are designed to move together. That has caused resolver conflicts when a newer core is selected alongside an older pinned `@tiptap/pm`.

Mitigations here:

1. `@tiptap/core`, `@tiptap/react`, and `@tiptap/starter-kit` are all exactly `3.31.4`.
2. `pnpm-workspace.yaml` overrides hold `@tiptap/core` and `@tiptap/pm` on `3.31.4` (pnpm 11 no longer reads these settings from `package.json`).
3. `.npmrc` enables strict peer-dependency checks.
4. The first successful `pnpm install` should produce a lockfile; commit it before adding more extensions.
5. Add any future `@tiptap/*` packages at the same release as the existing Tiptap packages and run `pnpm check`.

## Recommended alternative: Lexical

**Lexical is the best alternative to evaluate** (current line checked: 0.53.0). It is React-first, modular, and avoids Tiptap's broad ProseMirror extension graph. It is a strong option if the editor will become highly custom or if dependency synchronization becomes costly.

Do **not** swap it into this starter without a content adapter. The stored `Blocks` payload is already shaped like a Tiptap/ProseMirror document. Lexical uses a different editor-state schema, so changing editors requires one of these strategies:

- translate Tiptap JSON to and from Lexical state at the UI boundary;
- migrate every stored draft and update the publisher; or
- store a neutral content model and build adapters for both editors.

For the current workflow, Tiptap is the lowest-risk first implementation. Lexical is the recommended alternative for a planned schema migration, not a drop-in package replacement.
