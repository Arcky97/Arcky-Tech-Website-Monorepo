import { NextResponse } from "next/server";
import { forwardCookies, googleApi } from "../proxy";
import { isSameOrigin } from "../origin";
import { publicEnv } from "@/config/env.public";

export async function POST(request: Request) {
  if (!isSameOrigin(request, publicEnv.PBS_EDITOR_URL, process.env.NODE_ENV === "production")) {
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