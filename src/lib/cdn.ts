export const CDN_BASE_URL = "https://cdn.sevenpreneur.com";

const LEGACY_STORAGE_HOST = "supabase.co";

export function cdnUrl(path: string): string {
  return `${CDN_BASE_URL}/${path.replace(/^\/+/, "")}`;
}

export function isStorageUrl(url: string): boolean {
  return url.startsWith(`${CDN_BASE_URL}/`) || url.includes(LEGACY_STORAGE_HOST);
}
