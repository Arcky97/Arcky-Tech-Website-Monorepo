export function isSameOrigin(request: Request, dashboardUrl: string | undefined, production: boolean) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  if (!dashboardUrl) {
    if (production) {
      throw new Error("Dashboard public URL is not configured.");
    }

    return origin === new URL(request.url).origin;
  }

  return origin === new URL(dashboardUrl).origin;
}
