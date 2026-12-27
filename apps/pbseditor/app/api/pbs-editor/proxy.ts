import { env } from "@/config/env";

export async function pbsEditorApi(path: string, request: Request, options: { method?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = {
    "x-api-key": env.API_KEY_WEBSITE!,
    cookie: request.headers.get("cookie") ?? ""
  };

  if (options.body !== undefined) headers["content-type"] = "application/json";

  return fetch(`${env.API_BASE_URL}/v1/pbs-editor/${path}`, {
    method: options.method ?? "GET",
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    cache: "no-store"
  });
}