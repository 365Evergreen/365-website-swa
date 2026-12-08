const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

export function slugFromPath(pathname: string): string | null {
  const match = /^\/edit\/([^/]+)\/?$/.exec(pathname);
  if (!match?.[1]) return null;

  try {
    const slug = decodeURIComponent(match[1]);
    return isValidSlug(slug) ? slug : null;
  } catch {
    return null;
  }
}

export function editorPath(slug: string): string {
  if (!isValidSlug(slug)) throw new Error('Enter a lowercase kebab-case slug.');
  return `/edit/${encodeURIComponent(slug)}`;
}
