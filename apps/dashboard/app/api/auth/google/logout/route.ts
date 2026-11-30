import { NextResponse } from "next/server";
import { forwardCookies, googleApi, isSameOrigin } from "../proxy";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Invalid request origin." },
      { status: 403 }
    );
  }

  const upstream = await googleApi("logout", request, {
    method: "POST"
  });

  const response = NextResponse.json(await upstream.json(), {
    status: upstream.status
  });

  forwardCookies(upstream, response);
  return response;
}