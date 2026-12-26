export function getPbsEditorOrigin(request: Request, pbsEditorUrl: string | undefined, production: boolean) {
  if (!pbsEditorUrl) {
    if (production) {
      throw new Error("PBS Editor public URL is not configured.");
    }
    return new URL(request.url).origin;
  }
  return new URL(pbsEditorUrl).origin;
}

export function isSameOrigin(request: Request, pbsEditorUrl: string | undefined, production: boolean) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  return origin === getPbsEditorOrigin(request, pbsEditorUrl, production);
}