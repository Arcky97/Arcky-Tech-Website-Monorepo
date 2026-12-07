import { env } from "@/config/env";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ date?: string }> }  
) {
  const { date } = await params;

  const res = await fetch(
    `${env.API_BASE_URL}/v1/finance${date ? `/${date}` : ""}`,
    {
      headers: {
        "x-api-key": env.API_KEY_WEBSITE!,
        cookie: req.headers.get("cookie") ?? ""
      }
    }
  );

  return NextResponse.json(await res.json(), {
    status: res.status
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const body = await req.json();
  const { itemId } = await params;

  const res = await fetch(
    `${env.API_BASE_URL}/v1/finance/${itemId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": env.API_KEY_WEBSITE!,
        cookie: req.headers.get("cookie") ?? ""
      },
      body: JSON.stringify(body)
    }
  );

  return NextResponse.json(await res.json(), {
    status: res.status
  });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const { itemId } = await params;

  const res = await fetch(
    `${env.API_BASE_URL}/v1/finance/${itemId}`,
    {
      method: "DELETE",
      headers: {
        "x-api-key": env.API_KEY_WEBSITE!,
        cookie: req.headers.get("cookie") ?? ""
      }
    }
  );

  return NextResponse.json(await res.json(), {
    status: res.status
  });
}