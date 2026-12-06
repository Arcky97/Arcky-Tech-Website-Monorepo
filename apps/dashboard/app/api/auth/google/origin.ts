export function getDashboardOrigin(request: Request, dashboardUrl: string | undefined, production: boolean) {
  if (!dashboardUrl) {
    if (production) {
      throw new Error("Dashboard public URL is not configured.");
    }

    return new URL(request.url).origin;
  }

  return new URL(dashboardUrl).origin;
}

export function isSameOrigin(request: Request, dashboardUrl: string | undefined, production: boolean) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  return origin === getDashboardOrigin(request, dashboardUrl, production);
}
