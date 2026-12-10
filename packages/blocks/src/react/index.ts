/**
 * React helpers for the shared block library.
 *
 * These are kept apart from the core entry point so the public site can render
 * blocks without pulling in the editor's React dependencies.
 */

export { useSelectedBlock } from "./useSelectedBlock";
export type { SelectedBlock } from "./useSelectedBlock";
