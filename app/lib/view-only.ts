export function onlyParamsChange(
  {
    currentUrl,
    nextUrl,
    formMethod,
  }: {
    currentUrl: URL;
    nextUrl: URL;
    formMethod?: string;
  },
  keys: readonly string[],
): boolean {
  if (formMethod !== undefined) return false;
  if (currentUrl.pathname !== nextUrl.pathname) return false;
  if (currentUrl.search === nextUrl.search) return false;
  const rest = (url: URL): string => {
    const params = new URLSearchParams(url.search);
    for (const key of keys) params.delete(key);
    params.sort();
    return params.toString();
  };
  return rest(currentUrl) === rest(nextUrl);
}
