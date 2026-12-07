import { env } from "@/config/env";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const requestUrl = new URL(req.url);
  const date = requestUrl.searchParams.get("date");
  const suffix = date ? `/${encodeURIComponent(date)}` : "";

  const res = await fetch(`${env.API_BASE_URL}/v1/finance${suffix}`, {
    headers: {
      "x-api-key": env.API_KEY_WEBSITE!,
      cookie: req.headers.get("cookie") ?? ""
    },
    cache: "no-store"
  });

  return NextResponse.json(await res.json(), {
    status: res.status
  });
}

export async function POST(req: Request) {
  const body = await req.json();

  const res = await fetch(`${env.API_BASE_URL}/v1/finance`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.API_KEY_WEBSITE!,
      cookie: req.headers.get("cookie") ?? ""
    },
    body: JSON.stringify(body)
  });

  return NextResponse.json(await res.json(), { 
    status: res.status 
  });
}