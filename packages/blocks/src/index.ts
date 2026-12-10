/**
 * `@e365website/blocks` — the shared content model for the e365 website.
 *
 * The editor, the public site and the pattern library all read and write the
 * same block tree, so the schema, the node extensions, the URL policy and the
 * block styles live here rather than in any one app.
 */

export {
  createEditorExtensions,
  type EditorExtensionOptions,
} from "./extensions/editorExtensions";
export { createSchemaExtensions } from "./extensions/schemaExtensions";
export {
  BlockFocus,
  deleteBlock,
  duplicateBlock,
  getActiveBlock,
  insertBlockAtSelection,
  moveBlock,
  selectBlockAtPos,
  type ActiveBlock,
} from "./extensions/blockFocus";
export {
  ImageUpload,
  type ImageUploadOptions,
} from "./extensions/imageUpload";

export {
  alignableTypes,
  colourableTypes,
  GlobalBlockAttributes,
  textAlignValues,
  widthableTypes,
  widthValues,
  type BlockWidth,
  type TextAlign,
} from "./schema/globalAttributes";
export { codeLanguages, type CodeLanguage } from "./schema/languages";

export {
  Accordion,
  AccordionBody,
  AccordionContent,
  AccordionHeader,
  AccordionSummary,
} from "./schema/nodes/accordion";
export { Callout, calloutTypes, type CalloutType } from "./schema/nodes/callout";
export { CodeBlock } from "./schema/nodes/codeBlock";
export { Column, Columns } from "./schema/nodes/columns";
export {
  Audio,
  createMediaNode,
  Iframe,
  Image,
  mediaAttributes,
  Video,
  Vimeo,
  YoutubeEmbed,
  type MediaNodeKind,
} from "./schema/nodes/media";

export {
  isTrustedEmbedOrigin,
  mediaUrl,
  trustedEmbedOrigins,
  type MediaProvider,
} from "./util/mediaUrl";
export { blockAttribute, setBlockAttribute } from "./util/blockAttributes";
export { blocksSchema, toEditorDocument } from "./util/schema";
