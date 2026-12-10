import { z } from 'zod';
import { blocksSchema } from '@e365website/blocks';

const slugSchema = z.string().regex(
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  'Slug must be lowercase kebab-case.',
);

export const postContentSchema = z.object({
  postId: z.string().min(1),
  title: z.string(),
  slug: z.string(),
  category: z.string().nullable(),
  featuredImage: z.string().nullable(),
  excerpt: z.string().optional(),
  status: z.string().optional(),
  Blocks: blocksSchema,
}).passthrough();

export const draftContentSchema = postContentSchema.extend({
  postId: z.union([z.string(), z.number()]).transform(String),
  title: z.string().min(1, 'Title is required.'),
  slug: slugSchema,
});
