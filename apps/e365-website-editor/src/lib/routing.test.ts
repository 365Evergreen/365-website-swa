import { describe, expect, it } from 'vitest';
import { editorPath, isValidSlug, slugFromPath } from './routing';

describe('draft routing', () => {
  it('accepts the Power Automate kebab-case slug format', () => {
    expect(isValidSlug('5-copilot-concepts-in-under-5-minutes')).toBe(true);
    expect(editorPath('5-copilot-concepts-in-under-5-minutes')).toBe('/edit/5-copilot-concepts-in-under-5-minutes');
  });

  it('rejects path traversal and mixed-case slugs', () => {
    expect(isValidSlug('../draft')).toBe(false);
    expect(isValidSlug('My-Draft')).toBe(false);
    expect(slugFromPath('/edit/%2E%2E%2Fsecret')).toBeNull();
  });

  it('reads a slug from the editor route', () => {
    expect(slugFromPath('/edit/hello-world')).toBe('hello-world');
    expect(slugFromPath('/other/hello-world')).toBeNull();
  });
});
