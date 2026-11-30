import { env } from "@/config/env";
import { NextResponse } from "next/server";


export async function googleApi(
  path: string,
  request: Request,
  options: { method?: "GET" | "POST"; body?: unknown } = {}
) {
  if (!env.API_BASE_URL || !env.API_KEY_WEBSITE) {
    throw new Error("Dashboard API configuration is missing.");
  }

  const headers: Record<string, string> = {
    "x-api-key": env.API_KEY_WEBSITE,
    cookie: request.headers.get("cookie") ?? ""
  };

  if (options.body !== undefined) {
    headers["content-type"] = "application/json";
  }

  return fetch(`${env.API_BASE_URL}/v1/auth/google/${path}`, {
    method: options.method ?? "GET",
    headers, 
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
    cache: "no-store",
    redirect: "manual"
  });
}

export function forwardCookies(
  upstream: Response,
  downstream: NextResponse
) {
  for (const cookie of upstream.headers.getSetCookie()) {
    downstream.headers.append("set-cookie", cookie);
  }

  downstream.headers.set("Cache-Control", "no-store");
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}