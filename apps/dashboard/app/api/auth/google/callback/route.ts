import { NextResponse } from "next/server";
import { forwardCookies, googleApi } from "../proxy";

export async function GET(request: Request) {
  const url = new URL(request.url);

  if (url.searchParams.has("error")) {
    return NextResponse.redirect(new URL("/finance?auth=cancelled", url));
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

  const response = NextResponse.redirect(new URL("/finance", url));
  forwardCookies(upstream, response);
  return response;
}