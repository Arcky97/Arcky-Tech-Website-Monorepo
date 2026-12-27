import { NextResponse } from "next/server";
import { pbsEditorApi } from "../proxy";

export async function GET(request: Request) {
  const upstream = await pbsEditorApi("projects", request);
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}

export async function POST(request: Request) {
  const body = await request.json();
  const upstream = await pbsEditorApi("projects", request, {
    method: "POST", body 
  });
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}