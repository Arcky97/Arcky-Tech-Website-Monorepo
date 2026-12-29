import { NextResponse } from "next/server";
import { pbsEditorApi } from "../proxy";


export async function GET(request: Request) {
  const url = new URL(request.url);
  const upstream = await pbsEditorApi(`activity?${url.searchParams.toString()}`, request);
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}

export async function POST(request: Request) {
  const body = await request.json();
  const upstream = await pbsEditorApi("activity", request, {
    method: "POST",
    body
  });
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const upstream = await pbsEditorApi(`activity?${url.searchParams.toString()}`, request, {
    method: "DELETE"
  });
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}