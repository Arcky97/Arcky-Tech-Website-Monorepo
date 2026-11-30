import { NextResponse } from "next/server";
import { googleApi } from "../proxy";

export async function GET(request: Request) {
  const upstream = await googleApi("me", request);

  const response = NextResponse.json(await upstream.json(), {
    status: upstream.status
  });

  response.headers.set("Cache-Control", "no-store");
  return response;
}