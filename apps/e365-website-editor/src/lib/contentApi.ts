import { draftContentSchema } from './contentSchema';
import type { DraftContent, LoadedDraft, SaveResult } from '../types/content';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly detail?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function resourceUrl(baseUrl: string, path: string): string {
  return `${baseUrl}/api/v1/${path}`;
}

async function errorFromResponse(response: Response, fallback: string): Promise<ApiError> {
  const detail = await response.text().catch(() => '');
  const message = response.status === 412
    ? 'This draft changed after you opened it. Reload before saving again.'
    : fallback;
  return new ApiError(message, response.status, detail || undefined);
}

export async function getDraft(baseUrl: string, slug: string, signal?: AbortSignal): Promise<LoadedDraft> {
  const response = await fetch(resourceUrl(baseUrl, `content/${encodeURIComponent(slug)}`), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    throw await errorFromResponse(response, 'Unable to load this draft.');
  }

  const parsed = draftContentSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new ApiError('The draft JSON does not match the expected content schema.', 502, parsed.error.message);
  }
  if (parsed.data.slug !== slug) {
    throw new ApiError('The route slug does not match the draft payload.', 502);
  }

  return {
    document: parsed.data,
    etag: response.headers.get('ETag'),
  };
}

export async function saveDraft(
  baseUrl: string,
  draft: DraftContent,
  etag: string | null,
): Promise<SaveResult> {
  const parsed = draftContentSchema.safeParse(draft);
  if (!parsed.success) {
    throw new ApiError('Fix the validation errors before saving.', 400, parsed.error.message);
  }

  const headers = new Headers({
    Accept: 'application/json',
    'Content-Type': 'application/json',
  });
  if (etag) headers.set('If-Match', etag);

  const response = await fetch(resourceUrl(baseUrl, `content/${encodeURIComponent(draft.slug)}`), {
    method: 'PUT',
    headers,
    body: JSON.stringify(parsed.data),
  });

  if (!response.ok) {
    throw await errorFromResponse(response, 'Unable to save this draft.');
  }

  return { etag: response.headers.get('ETag') ?? etag };
}

export async function uploadMedia(
  baseUrl: string,
  slug: string,
  file: File,
  maxBytes: number,
): Promise<void> {
  if (file.size > maxBytes) {
    throw new ApiError(`The file exceeds the ${(maxBytes / 1024 / 1024).toFixed(0)} MB limit.`, 413);
  }
  if (!file.type.startsWith('image/')) {
    throw new ApiError('Only image uploads are enabled in this starter.', 415);
  }

  const response = await fetch(
    resourceUrl(baseUrl, `media/${encodeURIComponent(slug)}/${encodeURIComponent(file.name)}`),
    {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    },
  );

  if (!response.ok) {
    throw await errorFromResponse(response, 'Unable to upload the image.');
  }
}

export function mediaUrl(baseUrl: string, slug: string, filename: string): string {
  return resourceUrl(
    baseUrl,
    `media/${encodeURIComponent(slug)}/${encodeURIComponent(filename)}`,
  );
}
