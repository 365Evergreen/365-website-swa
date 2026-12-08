import type { PostContent } from "../../types/content";

export function preparePostForSave(post: PostContent): PostContent {
  if (!post.title.trim()) throw new Error("Enter a post title before saving.");
  if (post.slug.trim()) return post;
  const slug = post.title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!slug) throw new Error("Enter a slug for this post before saving.");
  return { ...post, slug };
}
