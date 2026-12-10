# FSE-like blocks & patterns for the e365 website editor

## Context

The editor (`apps/e365-website-editor`) today has a thin block layer: an 18-entry
catalogue in `src/components/BlockDrawer/blocks.ts`, seven custom Tiptap nodes in
`src/components/tiptap/**`, and a floating toolbar that offers alignment that is
silently dropped (no `TextAlign` extension is registered). `vimeo` is in the
catalogue but has no node, so that insert throws. There is no per-block settings
panel, no patterns, no `/` command palette, no outline, and no shared UI package —
`@e365website/ui` is not a dependency of any app and has no `exports` map.

The goal is a WordPress FSE-style editing experience: a comprehensive block
library, a per-block inspector, insertable patterns and synced reusable blocks, a
slash palette and a document outline — all built on the shared `@e365website/ui`
design system, with blocks defined once in a new shared package so the editor and
the public site render identically.

Out of scope (user decision): template parts / site-level (header, footer)
editing and block themes.

## Findings that shape the plan

1. **The editor app is not in the root pnpm workspace.** Root `pnpm-lock.yaml` has
   no `apps/e365-website-editor` importer; the app carries its own
   `pnpm-workspace.yaml` (with the `@tiptap/*` overrides), `pnpm-lock.yaml` and
   `node_modules`. `workspace:*` links cannot work until the nested workspace is
   dissolved. This is Phase 0 and the biggest mechanical risk.
2. **`packages/ui` has stubs.** `components/forms/Combobox/Combobox.tsx` is a
   `// TODO: implement Combobox`. The Forms section of `components/index.ts` is
   an empty comment; `Toolbar` and `DataGrid` are missing from the export list.
   UI work must be gated on primitive readiness.
3. **The canonical extension set has real bugs**, safe to fix because stored JSON
   contains only `type`/`attrs`/`content`/`marks` — class names live in
   `renderHTML`, not in storage: image nodes drop `alt`; there is no `vimeo` node;
   `iframe` has no `provider` attribute.
4. **`extensions.ts` vs `blockExtensions.ts` diverge badly.** `blockExtensions.ts`
   registers `image` twice, defines different `columns`/`accordion` content
   expressions, and omits `Callout`, the custom `CodeBlock` and `Accordion`.
   `extensions.ts` uses an `AccordionHeader.extend({name})` aliasing hack.
   One of them is not the schema stored content was authored against.
5. **Token names do not line up.** `TiptapEditor/Prose.module.css` uses
   `--accent`, `--radius`, `--border`, `--muted`, `--surface`, `--mono`; the
   shared tokens define `--color-accent`, `--radius-md`, `--color-border`,
   `--color-text-muted`, `--color-surface`, `--font-mono`. The short names are
   undefined today, so those rules silently do nothing.

## Architecture

```
packages/blocks/        @e365website/blocks — content model, node extensions,
                        registry, patterns, inspector schemas, renderers
packages/ui/            @e365website/ui — design system (made consumable)
apps/e365-website-editor/   editor: inserter, inspector, palette, outline
apps/e365-web-public/       public site: renders the same Blocks JSON
```

Both new and existing packages are consumed **from source** via a `exports` map
(no build step): Vite 8 compiles workspace-linked TS and CSS Modules natively,
there is no `dist` to keep in sync, and both consumers are Vite apps. Each
consuming app adds `paths` into its tsconfig so resolution never depends on
symlink state, and includes the package sources in its program.

## Phases

### Phase 0 — Workspace unification (prerequisite, no feature work)

- Delete `apps/e365-website-editor/pnpm-workspace.yaml` and its `pnpm-lock.yaml`.
- Move the `@tiptap/core` / `@tiptap/pm` `3.31.4` overrides into the **root**
  `pnpm-workspace.yaml`; keep the existing `catalog:` block.
- Move the editor's `.npmrc` (`save-exact`, `strict-peer-dependencies`) to the root.
- Re-install once from the root; fix the root `tsconfig.json` reference to
  `apps/e365-web-public` (currently `apps/e365-website-public`).
- Add root `"check": "pnpm -r check"` and a `check` script per package/app.

*Green:* `pnpm --filter @e365website/editor check` and the public app build pass.
Do this alone and first — it is the one step that re-resolves the dependency tree.

### Phase 1 — `@e365website/blocks` skeleton + node migration

Create `packages/blocks` with `src/{schema,extensions,registry,inspector,patterns,render,util,styles}`
and `src/react` (React-only helpers). Split the extension set into
`createSchemaExtensions()` (nodes + marks) and `createEditorExtensions()`
(+ `Placeholder`, `FileHandler`/`ImageUpload`, `BlockFocus`).

Move `apps/e365-website-editor/src/components/tiptap/**` into
`packages/blocks/src/schema/nodes/**` **keeping every node name verbatim**:
`paragraph`, `heading`, `bulletList`, `orderedList`, `blockquote`, `codeBlock`,
`horizontalRule`, `image`, `video`, `audio`, `youtube`, `iframe`, `callout`,
`columns`, `column`, `accordion`, `accordionHeader`, `accordionContent` (plus the
`accordionSummary` / `accordionBody` aliases, registered as real nodes rather
than `.extend()` hacks). Keep `parseHTML` tags unchanged so HTML round-trips
still parse.

Convert the node CSS Modules to one global `packages/blocks/src/styles/blocks.css`
with stable `.e365-*` class names, emitted by `renderHTML` — CSS Modules cannot
be reproduced in a server-side render path.

Fix, do not preserve: add `alt` to the image node; add a real `vimeo` node; add
`provider` to `iframe`; add a global-attributes extension supplying `textAlign`,
`width` and colour attributes to block nodes so alignment actually works.

Delete `src/components/RichTextEditor/blockExtensions.ts` and reduce
`src/components/TiptapEditor/extensions.ts` to a re-export. Change
`useContentEditor` to take the extension list as a parameter.

*Green:* editor builds, all tests pass, a saved draft reopens with identical content.

### Phase 2 — Block registry

One registry, four consumers (inserter, slash palette, inspector, outline).

```ts
interface BlockDefinition {
  id: string;            // registry id — never the Tiptap node name
  nodeType: string;      // Tiptap node name
  label: string; description: string;
  category: "text" | "media" | "layout" | "design" | "embed" | "advanced";
  icon: LucideIcon; keywords: readonly string[];
  kind: "block" | "atom" | "inline";
  isMedia?: boolean; mediaKind?: "image" | "video" | "audio" | "embed";
  create: () => JSONContent;
  inspector?: { groups: readonly InspectorGroup[]; customPanel?: string };
  variants?: readonly BlockVariant[];
  internal?: boolean;    // container nodes, never inserted directly
}
```

`id` ≠ `nodeType` on purpose (`heading2` → node `heading` level 2; `embed` →
node `iframe`; `columns2`/`columns3` → node `columns`). Lookups by node type
are many-to-one, so the inspector resolves controls by matching a definition's
declared attribute names against the selected node's actual attrs.

Move `mediaUrl` to `packages/blocks/src/util/mediaUrl.ts`, `createBlock` becomes
each definition's `create`, `searchBlocks` becomes `util/fuzzy.ts`.
`BlockDrawer/blocks.ts` and `BlockDrawer/types.ts` are deleted; `BlockType`
becomes `BlockId` derived from the registry.

*Green:* the inserter shows the same blocks as before.

### Phase 3 — New block set + inspector

New nodes (existing names untouched): `group`, `cover`, `mediaText`,
`buttons` + `button`, `spacer`, `separator`, `socialLinks`, `search`,
`pullQuote`, `taskList` + `taskItem`, `table` (+ row/cell/header via
`@tiptap/extension-table*` at `3.31.4`).

Inspector: **attribute-driven generic panel**, with an escape hatch for compound
widgets. Control vocabulary (pure data, in the shared package):
`text | textarea | select | toggle | number | color | alignment | icon | repeater | group`.
Declarations live in the registry (part of the block contract); the widgets live
in `packages/ui`; the generic panel lives in the editor app.

Selection tracking: `useSelectedBlock(editor)` resolves the **top-level** block
via `selection.$from.node(1)` — the same rule `getActiveBlock` in
`BlockFocus.ts` already uses — and re-derives on every transaction. Writes go
through `setBlockAttribute(state, pos, attribute, value)` using
`tr.setNodeMarkup`, **not** `editor.commands.updateAttributes`, which today
targets the nested paragraph rather than the block.

Right pane becomes two stacked sections: **Block** (inspector, shown when a block
is selected) and **Post** (the existing `SettingsDrawer` metadata).

*Green:* new blocks insert and round-trip; the inspector edits the correct node.

### Phase 4 — Patterns + synced reusable blocks

`PatternDefinition { id, name, description, category, icon, keywords, blocks: JSONContent[], origin }`.
Built-in patterns ship as code in `packages/blocks/src/patterns/builtins.ts`
(hero, two-column feature, FAQ accordion, CTA band, three feature cards, team grid).

Insertion: extend `insertBlockAtSelection` into `insertBlocksAtSelection(state, blocks[], append)`
in `packages/blocks/src/util/insert.ts` — the single insertion path for the
inserter, the palette, patterns and reusable blocks. It builds a `Fragment`,
preserves the column-aware rule, replaces an empty textblock, appends at the end,
and adds a trailing paragraph after a leaf.

Reusable blocks: a `reusableBlock` node (`content: "block+"`) with
`attrs { ref, title, version, locked }` that keeps a content snapshot so the
public site renders it without reaching the library. Storage, v1 per-post:
`contentdrafts/posts/{postId}/reusables.json`; service
`apps/e365-website-editor/src/services/libraryService.ts` mirroring
`blobService.ts` (ETag + `If-Match`). `syncReusableBlocks(editor, records)`
replaces stale, unlocked instances in one transaction.

*Green:* patterns insert atomically; reusable blocks persist and re-sync.

### Phase 5 — Slash palette + outline

Palette: use a suggestion-style Tiptap extension (`packages/blocks/src/extensions/slashCommand.ts`)
that owns the trigger char, query range and cleanup; the editor app injects a
React renderer, so the shared package stays React-free. `↑`/`↓` move,
`Enter` inserts, `Esc` closes leaving the typed text. Items are blocks **and**
patterns, fuzzy-filtered. Position with `editor.view.coordsAtPos` — no `tippy`
dependency. Replaces the `handleKeyDown` branch and the `onSlash` parameter in
`useContentEditor`.

Outline: `util/outline.ts` builds `OutlineEntry[]` from the doc (depth 0
top-level, depth 1 inside `group`/`column`/`accordionContent`). The left drawer
becomes two tabs — **Insert** and **Outline** — using the shared `Tabs`/`TabsList`
primitive, with a topbar outline button that opens the drawer on the Outline tab.
Selecting an entry dispatches `selectBlockAtPos` (exported from the shared
package) and scrolls into view; the inspector follows automatically.

*Green:* keyboard-only flow works.

### Phase 6 — `packages/ui` adoption

`packages/ui/package.json` gains `exports` (`"."`, `"./styles/tokens.css"`,
`"./styles/reset.css"`, `"./styles/layout.css"`, `"./tokens.css"`),
`types`, `main` and `sideEffects: ["**/*.css"]`. Do **not** add a wildcard
subpath. Apps import the CSS once at their entry point.

Primitives to add: `Drawer` (replaces the bespoke drawer shells), `Field`
(label + control + help + error, with `aria-describedby` wiring), `Switch`,
`ColorField`, `NumberField`, `SegmentedControl`, `IconPicker`, `Tabs`.
Also export the Forms section, implement `Combobox` (currently a stub — it is
the natural base for block search), and add the missing `Toolbar` / `DataGrid`
exports.

Tokens to add in `packages/ui/src/styles/tokens.css` with matching dark-mode and
high-contrast overrides: canvas/paper surfaces, block-outline colours, drawer and
panel widths, panel border/background, the block colour palette, inspector spacing.

Migration: `src/index.css` → tokens only (drop the hardcoded `#0f6cbd` focus
outline in favour of `var(--focus-ring)`); `EditorWorkspace` onto
`CmsThreePaneLayout` (already exported) + `Button`; `BlockDrawer` onto
`Drawer`/`Tabs`/`Combobox`/`Field`; `SettingsDrawer` onto `Drawer`/`Field`;
`BlockToolbar` onto `Toolbar`; new inspector and palette onto the new primitives;
then the remaining `*.module.css` off raw hex/px values.

*Green:* visually equivalent, dark mode works, and no raw hex remains in app CSS.

### Phase 7 — Public renderer

`packages/blocks/src/render/` — a **hand-rolled React renderer** over the JSON
tree, not Tiptap `generateHTML`: it is SSR-friendly, keeps ProseMirror out of the
public bundle, and gives real semantics (`figure`/`figcaption`, lazy loading,
aspect-ratio wrappers). Drift is neutralised by shared `schema/attributeSpecs.ts`
— the same specs generate both the Tiptap `addAttributes()` and the renderer's
props — plus parity tests. Unknown node types render a fallback notice, not a
crash.

The editor's preview (`TiptapEditor/Prose.tsx`) switches to the same renderer,
so there is exactly one renderer in production use.

Public app: routes `/` (post list), `/posts/:slug` (article), `/preview/:postId`,
with a pluggable `src/services/contentSource.ts` interface
(`listPosts`, `getPostBySlug`, `getDraft`).

*Green:* both apps build; the public app renders a fixture post.

### Phase 8 — Hardening

Full a11y pass on the new UI, keyboard alternatives for the palette and
inspector, empty/loading/error states for the pattern library and reusable
blocks (Azure failures are a first-class case), outline performance
(`requestIdleCallback` debounce), final root `pnpm check`.

## Critical files

- `apps/e365-website-editor/src/pages/EditPost/EditorWorkspace.tsx` — the
  three-pane surface hosting the inserter, inspector, palette and outline.
- `apps/e365-website-editor/src/components/TiptapEditor/extensions.ts` and
  `src/components/RichTextEditor/blockExtensions.ts` — the two divergent
  extension sets to dissolve into `packages/blocks/src/extensions/*`.
- `apps/e365-website-editor/src/components/BlockDrawer/blocks.ts` — the
  catalogue, `mediaUrl` and `createBlock` that become the registry and `util/*`.
- `apps/e365-website-editor/src/components/TiptapEditor/BlockFocus.ts` —
  `getActiveBlock`, `insertBlockAtSelection`, `moveBlock`/`duplicateBlock`/
  `deleteBlock`, and the `selectBlock` logic the outline reuses.
- `packages/ui/package.json` and `packages/ui/src/components/index.ts` — the
  `exports` map and the missing primitive/Form exports.
- `pnpm-workspace.yaml` — where the nested workspace is dissolved and the
  `@e365website/*` links are established.

## Verification

1. `pnpm install` at the root, then `pnpm check` at the root — typecheck,
   tests and build for `packages/ui`, `packages/blocks` and both apps.
2. `pnpm dev` → editor: open a draft and confirm existing callouts, columns,
   accordions and images still render and edit (the migration regression check);
   `/` opens the palette and fuzzy-search finds "2 Columns"; selecting a callout
   shows Type / Alignment / Background and the change survives a save; a pattern
   inserts several blocks in one action; the Outline tab lists the document and
   clicking an entry selects the block; a keyboard-only pass through the palette
   and drawers; dark mode via `data-theme="dark"` on `<html>`.
3. `pnpm dev:public` → the public app renders a fixture post with the same block
   set; compare against the editor preview.
4. Screenshot pass at desktop and narrow widths, per `.claude/skills/modern-web-design` §5.
5. After saving, fetch `contentdrafts/posts/{postId}/post.json` and confirm
   `Blocks` still contains only `type`/`attrs`/`content`/`marks` — no class
   names, no new top-level keys beyond `Blocks`.

## Risks

1. **Workspace unification** re-resolves the editor's dependency tree and may
   surface version drift (root Vite 8.3.8 vs app 8.4.0). Mitigate: do it alone,
   first, and preserve the editor's exact dep versions in the root workspace.
2. **`packages/ui` stubs** — migrating block search onto `Combobox` before
   implementing it is a silent regression. Mitigate: primitive-first ordering.
3. **Two renderers drifting** — mitigated by shared attribute specs, parity
   tests, and the editor preview using the same React renderer.
4. **CSS Module → global class change** — stored JSON is unaffected, but grep the
   repo for the hashed module class names before switching.
5. **Site-wide reusable blocks are last-writer-wins** — ship per-post first.
6. **Strict TS** (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) —
   the blocks package inherits `packages/tsconfig/base.json`.
7. **Vitest CSS handling** for CSS Modules imported from `packages/ui` — verify
   class-name proxying, else set `test.css: true`.

## Open questions (deferred, not blocking)

- Where published content lives — there is no published container and `status` is
  metadata only. The renderer is independent of the data source; the public app
  uses a pluggable `contentSource`.
- Whether user-authored patterns (beyond code-defined built-ins) are needed.
- Whether `table` and `taskList` ship in v1 or a later phase (they add six
  `@tiptap/extension-*` packages).
- Whether a standalone reusable-block library screen is needed, or only
  save-selection / insert / sync inside the post editor.
