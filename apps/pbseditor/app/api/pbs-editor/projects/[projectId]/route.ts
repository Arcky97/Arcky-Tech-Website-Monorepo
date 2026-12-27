import { NextResponse } from "next/server";
import { pbsEditorApi } from "../../proxy";

export async function PATCH(request: Request, { params }: {
  params: Promise<{ projectId: string }> 
}) {
  const { projectId } = await params;
  const body = await request.json();
  const upstream = await pbsEditorApi(`projects/${projectId}`, request, {
    method: "PATCH", body 
  });
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}

export async function DELETE(request: Request, { params }: {
  params: Promise<{ projectId: string }>
}) {
  const { projectId } = await params;
  const upstream = await pbsEditorApi(`projects/${projectId}`, request, {
    method: "DELETE"
  });
  return NextResponse.json(await upstream.json(), { status: upstream.status });
}