import type { JSONContent } from "@tiptap/core";

export interface PostContent {
  postId: string;
  title: string;
  slug: string;
  category: string | null;
  featuredImage: string | null;
  excerpt?: string | undefined;
  status?: string | undefined;
  Blocks: JSONContent[];
  [key: string]: unknown;
}

export type DraftContent = PostContent;

export interface LoadedDraft {
  document: DraftContent;
  etag: string | null;
}

export interface SaveResult {
  etag: string | null;
}

export type Content = PostContent | DraftContent;
