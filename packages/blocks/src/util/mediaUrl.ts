/**
 * Media URL policy shared by the editor, the node renderers and the public site.
 *
 * Every media source must be a credential-free HTTPS URL. YouTube and Vimeo
 * links are canonicalised to their privacy-preserving embed URLs.
 */

export type MediaProvider = "image" | "video" | "audio" | "youtube" | "vimeo" | "embed";

export function mediaUrl(type: MediaProvider, input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Enter a complete HTTPS URL.");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Use an HTTPS URL without embedded credentials.");
  }
  if (type === "youtube") {
    const host = url.hostname;
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1);
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(host)) {
      id = url.pathname === "/watch" ? url.searchParams.get("v") : /^\/(?:embed|shorts)\/([^/]+)$/.exec(url.pathname)?.[1] ?? null;
    }
    if (!id || !/^[\w-]{11}$/.test(id)) throw new Error("Enter a valid YouTube video URL.");
    return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  if (type === "vimeo") {
    if (!["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(url.hostname)) {
      throw new Error("Enter a valid Vimeo video URL.");
    }
    const id = /^\/(?:video\/)?(\d+)\/?$/.exec(url.pathname)?.[1];
    if (!id) throw new Error("Enter a valid Vimeo video URL.");
    return `https://player.vimeo.com/video/${id}`;
  }
  return url.href;
}

/** Embed origins that are allowed to keep `allow-same-origin` and a strict referrer policy. */
export const trustedEmbedOrigins = [
  "https://www.youtube-nocookie.com",
  "https://player.vimeo.com",
] as const;

export function isTrustedEmbedOrigin(src: string): boolean {
  try {
    return (trustedEmbedOrigins as readonly string[]).includes(new URL(src).origin);
  } catch {
    return false;
  }
}
