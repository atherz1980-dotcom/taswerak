const SAFE_PATH = /^[a-zA-Z0-9/._-]+$/;

export function parseStorageObjectRef(
  rawUrl: string | undefined
): { bucket: string; path: string } | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    const match = parsed.pathname.match(
      /\/storage\/v1\/object\/(?:sign|public|authenticated)\/([^/]+)\/(.+)$/
    );
    if (!match) return null;
    const bucket = match[1];
    const path = decodeURIComponent(match[2]);
    if (!SAFE_PATH.test(path) || path.includes("..")) return null;
    return { bucket, path };
  } catch {
    return null;
  }
}

export function isSafeStoragePath(path: string): boolean {
  return SAFE_PATH.test(path) && !path.includes("..");
}
