import { NextResponse } from "next/server";
import { forwardCookies, googleApi } from "../proxy";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const lng = url.searchParams.get("lng") ?? "en-GB";

  const upstream = await googleApi("login?app=pbs-editor", request);

  if (!upstream.ok) {
    return NextResponse.json(
      { success: false, message: "Unable to start Google sign-in." },
      { status: 502 }
    );
  }

  const data = await upstream.json() as {
    url?: string };

  if (!data.url) {
    return NextResponse.json(
      { success: false, message: "Google sign-in URL was not returned." },
      { status: 502 }
    );
  }

  const response = NextResponse.redirect(data.url);

  response.cookies.set("pbs_editor_lng", lng, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600
  });

  forwardCookies(upstream, response);
  return response;
}