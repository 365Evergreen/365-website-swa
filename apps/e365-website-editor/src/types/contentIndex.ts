import { z } from "zod";

const pageCountSchema = z.union([
  z.number().int().nonnegative(),
  z.string().regex(/^\d+$/, "pageCount must be a non-negative integer"),
]);

export const pageIndexItemSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/, "Invalid page id"),
  title: z.string().min(1),
  status: z.string().min(1),
  modified: z.iso.datetime({ offset: true }),
  category: z.string().min(1).nullable(),
  slug: z.string().min(1),
});

const rawPageContentIndexSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.iso.date(),
  version: z.string().min(1),
  pageCount: pageCountSchema,
  pages: z.array(pageIndexItemSchema),
});

export type PageIndexItem = z.infer<typeof pageIndexItemSchema>;

// Schema for posts index

const postCountSchema = z.union([
  z.number().int().nonnegative(),
  z.string().regex(/^\d+$/, "postCount must be a non-negative integer"),
]);

export const postIndexItemSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/, "Invalid post id"),
  title: z.string().min(1),
  status: z.string().min(1),
  modified: z.iso.datetime({ offset: true }),
  category: z.string().min(1).nullable(),
  slug: z.string().min(1),
});

const rawPostContentIndexSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.iso.date(),
  version: z.string().min(1),
  postCount: postCountSchema,
  posts: z.array(postIndexItemSchema),
});

export type ContentIndexItem = z.infer<typeof postIndexItemSchema>;

export interface ContentIndex {
  schemaVersion: 1;
  generatedAt: string;
  version: string;
  postCount: number;
  posts: ContentIndexItem[];
}

export function parseContentIndex(input: unknown): ContentIndex {
  const parsed = rawPostContentIndexSchema.parse(input);
  return {
    ...parsed,
    postCount:
      typeof parsed.postCount === "string"
        ? Number.parseInt(parsed.postCount, 10)
        : parsed.postCount,
  };
}
