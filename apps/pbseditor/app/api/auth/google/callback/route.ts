import { NextResponse } from "next/server";
import { publicEnv } from "@/config/env.public";
import { getPbsEditorOrigin } from "../origin";
import { forwardCookies, googleApi } from "../proxy";

function readLngCookie(request: Request): string {
  const match = request.headers.get("cookie")?.match(/(?:^|;\s*)pbs_editor_lng=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "en-GB";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const production = process.env.NODE_ENV === "production";
  const origin = getPbsEditorOrigin(request, publicEnv.PBS_EDITOR_URL, production);
  const lng = readLngCookie(request);

  if (url.searchParams.has("error")) {
    return NextResponse.redirect(new URL(`/${lng}/home?auth=cancelled`, origin));
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    return NextResponse.json(
      { success: false, message: "Invalid google callback." },
      { status: 400 }
    );
  }

  const upstream = await googleApi("callback", request, {
    method: "POST",
    body: { code, state }
  });

  if (!upstream.ok) {
    const response = NextResponse.json(
      { success: false, message: "Google sign-in failed." },
      { status: upstream.status }
    );

    forwardCookies(upstream, response);
    return response;
  }

  const response = NextResponse.redirect(new URL(`/${lng}/home`, origin));
  forwardCookies(upstream, response);
  return response;
}