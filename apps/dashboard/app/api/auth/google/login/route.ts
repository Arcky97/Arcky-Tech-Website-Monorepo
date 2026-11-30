import { NextResponse } from "next/server";
import { forwardCookies, googleApi } from "../proxy";

export async function GET(request: Request) {
  const upstream = await googleApi("login", request);

  if (!upstream.ok) {
    return NextResponse.json(
      { success: false, message: "Unable to start Google sign-in."},
      { status: 502 }
    );
  }

  const data = await upstream.json() as { url?: string };

  if (!data.url) {
    return NextResponse.json(
      { success: false, message: "Google sign-in URL was not returned."},
      { status: 502 }
    );
  }

  const response = NextResponse.redirect(data.url);
  forwardCookies(upstream, response);
  return response;
}