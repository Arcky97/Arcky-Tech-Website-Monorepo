import { NextResponse } from "next/server";
import { publicEnv } from "@/config/env.public";
import { getDashboardOrigin } from "../origin";
import { forwardCookies, googleApi } from "../proxy";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const production = process.env.NODE_ENV === "production";
  const origin = getDashboardOrigin(request, publicEnv.DASHBOARD_URL, production);
  if (url.searchParams.has("error")) {
    const origin = getDashboardOrigin(request, publicEnv.DASHBOARD_URL, production);
    return NextResponse.redirect(new URL("/finance?auth=cancelled", origin));
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    return NextResponse.json(
      { success: false, message: "Invalid Google callback." },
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


  const response = NextResponse.redirect(new URL("/finance", origin));
  forwardCookies(upstream, response);
  return response;
}