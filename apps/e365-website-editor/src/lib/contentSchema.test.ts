import { describe, expect, it } from 'vitest';
import { draftContentSchema } from './contentSchema';

const sample = {
  postId: '00001',
  title: '5 Copilot concepts in under 5 minutes',
  slug: '5-copilot-concepts-in-under-5-minutes',
  category: 'Copilot',
  featuredImage: 'featuredImage.webp',
  Blocks: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }],
};

describe('draftContentSchema', () => {
  it('accepts the current blob document shape', () => {
    expect(draftContentSchema.safeParse(sample).success).toBe(true);
  });

  it('preserves additional workflow fields', () => {
    const parsed = draftContentSchema.parse({ ...sample, approvalState: 'Draft' });
    expect(parsed.approvalState).toBe('Draft');
  });

  it('converts an existing document to an array of blocks', () => {
    const parsed = draftContentSchema.parse({ ...sample, Blocks: { type: 'doc', content: sample.Blocks } });
    expect(parsed.Blocks).toEqual(sample.Blocks);
  });
});
