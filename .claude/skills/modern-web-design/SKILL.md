---
name: modern-web-design
description: Modern web UI design + accessibility rules for this monorepo (React 19, CSS Modules, shared design tokens in packages/ui/src/styles/): anti-AI-slop layout/typography/color, WCAG 2.2 AA contrast/focus/keyboard/ARIA, form accessibility, dark mode and reduced motion via tokens. Load whenever building, styling, restyling, or reviewing UI in apps/ or packages/ui — "make it look modern", "style this component", "is this accessible", "fix the a11y", "design review".
---

# modern-web-design

Design bar for every UI in this monorepo. Stack: React 19 + TypeScript, **CSS Modules
co-located with each component** (`Component/Component.tsx` + `Component/Component.module.css`),
shared design tokens in `packages/ui/src/styles/` (`tokens.css`, `reset.css`, `layout.css`),
icons from `lucide-react`. Apps live in `apps/`, shared components in `packages/ui/src/`.

## 1. Use the shared token system — never hardcode

- Import tokens once at the app entry: `import '@paulibaby/ui/styles/tokens.css'`
  (`@paulibaby/ui/tokens.css` re-exports it), plus `reset.css` / `layout.css` as needed.
  Component-level overrides go in the component's own `.module.css`.
- In CSS, use tokens only: `var(--color-text-primary)`, `var(--space-4)`, `var(--radius-md)`,
  `var(--shadow-sm)`, `var(--transition-fast)`, `var(--font-size-sm)`, `var(--focus-ring)`.
  **No raw hex/rgb/px values in component CSS** — that breaks dark mode and theming.
- Dark mode comes free via `[data-theme="dark"]` overrides already in `tokens.css`; same for
  `prefers-reduced-motion` (transitions zeroed) and `prefers-contrast: high`.
- Icons: `import { Pencil } from 'lucide-react'` and `<Pencil size={16} />`. Do NOT use
  `<Icon name="..." />` — lucide-react 1.x's `Icon` takes an `icon` prop, not `name`
  (`tsc` fails on `name=`).

## 2. Anti-AI-slop rules (what makes UI look machine-generated — avoid)

- No uniform 3-column card grids, no rows of identical stat tiles, no gradient
  hero/banner backgrounds, no glassmorphism blobs, no emoji as icons, no purple-blue
  gradient accents.
- One clear primary action per view (single filled/high-contrast button); everything
  else secondary/tertiary. Real hierarchy: one `h1`, section headings, whitespace from
  the spacing scale — not more boxes.
- Design real states, not just the happy path: empty state with guidance + action (the
  form-builder canvas does this: "No fields yet / Drop zone active"), loading, error
  with recovery action.
- Use the type scale (`--font-size-xs…xl`, `--font-weight-*`) and the system font stack
  (`--font-sans`); don't introduce a new webfont per component.
- Content first: labels and copy should be specific to the domain (form fields, tables),
  not lorem-ipsum or generic "Card Title".

## 3. Accessibility (WCAG 2.2 AA) — non-negotiable

- **Contrast**: text ≥ 4.5:1 (large text ≥ 3:1) against its background — the token pairs
  are chosen for this; verify if you add a color. Use `prefers-contrast` block, don't fight it.
- **Focus**: every interactive element must show `:focus-visible` with
  `var(--focus-ring)` (never `outline: none` without a replacement). Check keyboard-only
  flows end to end.
- **Semantics & landmarks**: `header`/`nav`/`aside`/`main`/`footer`, one `h1` per view,
  lists as `<ul>/<li>`, buttons as `<button>`. Icon-only buttons need `aria-label`.
  Disclosure/nav widgets: `aria-expanded`, `aria-current`/`aria-selected` (see
  `TreeNavigation`).
- **Forms**: every input has a `<label htmlFor>`; required marked in text, not just `*`;
  errors via `role="alert"` + `aria-describedby` pointing at the message; `aria-invalid` on
  the field. Group related fields with `fieldset`/`legend`.
- **Drag & drop**: provide a keyboard/pointer alternative — palette items are
  `role="button"` + `tabIndex={0}` with dnd-kit `KeyboardSensor`, keep that pattern.
- **Motion**: only `--transition-*` tokens; reduced-motion users get 0ms automatically.
- **Images/media**: `alt` text (decorative → `alt=""` + `aria-hidden`).

## 4. Component structure

- One directory per component: `Component/Component.tsx` + `Component/Component.module.css`,
  exported from the nearest `index.ts`. Styles override shared tokens in the module file;
  global styles only in `packages/ui/src/styles/`.
- Props: `className`/`style` passthrough for layout overrides; keep components
  presentational, state in context/hooks (see form-builder's `FormBuilderContext`).

## 5. Verify before calling it done

- Drive the real app headlessly and screenshot it — e.g. for `apps/admin`:
  `cd apps/admin && node .claude/skills/run-admin/driver.mjs smoke`
  (screenshots land in `apps/admin/.claude/skills/run-admin/shots/`). Look at the
  screenshot; check dark mode (`data-theme="dark"`) and a narrow viewport too.
- Tab through the new UI with the keyboard; run the app's typecheck
  (`pnpm --filter <app> exec tsc -b` — note: pre-existing errors exist in the form-builder
  scaffold, so compare against the baseline).
- Checklist: tokens only? focus-visible? keyboard? labels/errors? empty/loading/error
  states? contrast? reduced motion? dark mode? one primary action? no slop patterns?
