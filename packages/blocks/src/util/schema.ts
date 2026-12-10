import type { JSONContent } from "@tiptap/core";
import { z } from "zod";

const nodeSchema: z.ZodType<JSONContent> = z.lazy(() => z.object({
  type: z.string().min(1),
  attrs: z.record(z.string(), z.unknown()).optional(),
  content: z.array(nodeSchema).optional(),
  text: z.string().optional(),
  marks: z.array(z.object({
    type: z.string().min(1),
    attrs: z.record(z.string(), z.unknown()).optional(),
  }).passthrough()).optional(),
}).passthrough().transform(({ type, attrs, content, text, marks, ...extra }) => ({
  ...extra,
  type,
  ...(attrs === undefined ? {} : { attrs }),
  ...(content === undefined ? {} : { content }),
  ...(text === undefined ? {} : { text }),
  ...(marks === undefined ? {} : {
    marks: marks.map(({ type: markType, attrs: markAttrs, ...markExtra }) => ({
      ...markExtra, type: markType, ...(markAttrs === undefined ? {} : { attrs: markAttrs }),
    })),
  }),
})));

export const blocksSchema = z.preprocess((input: unknown) => {
  let value = input;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      throw new Error("Blocks contains invalid JSON.");
    }
  }
  if (value && typeof value === "object" && "type" in value && value.type === "doc") {
    return "content" in value ? value.content : [];
  }
  return value;
}, z.array(nodeSchema.refine((node) => !["doc", "text"].includes(node.type ?? ""), "Expected a block node.")));

export function toEditorDocument(blocks: JSONContent[]): JSONContent {
  return { type: "doc", content: blocks };
}
