import { env } from "@/config/env";
import { NextResponse } from "next/server";
import { pbsEditorApi } from "../proxy";

export async function GET(request: Request) {
  const upstream = await pbsEditorApi("preferences", request);
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}

export async function PUT(request: Request) {
  const body = await request.json();
  const upstream = await pbsEditorApi("preferences", request, {
    method: "PUT", body 
  });
    return NextResponse.json(await upstream.json(), { status: upstream.status });
}