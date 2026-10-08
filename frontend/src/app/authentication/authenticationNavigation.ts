const RETURN_PATH_KEY =
  'spt.authentication.return-path';

const DEFAULT_RETURN_PATH =
  '/';

export function saveAuthenticationReturnPath(
  path: string,
): void {
  sessionStorage.setItem(
    RETURN_PATH_KEY,
    normalizeInternalPath(path),
  );
}

export function readAuthenticationReturnPath():
  string {

  const path =
    sessionStorage.getItem(RETURN_PATH_KEY);

  return normalizeInternalPath(path);
}

export function clearAuthenticationReturnPath():
  void {

  sessionStorage.removeItem(RETURN_PATH_KEY);
}

export function normalizeInternalPath(
  path: string | null | undefined,
): string {
  if (
    !path ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.includes('\\') || [...path].some(character => character.charCodeAt(0) <= 32) ||
    /^\/(?:login|authentication\/callback)(?:[/?#]|$)/.test(path)
  ) {
    return DEFAULT_RETURN_PATH;
  }

  return path;
}
