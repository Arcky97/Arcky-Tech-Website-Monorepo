import { env } from "@/config/env";
import { NextResponse } from "next/server";

const USE_MOCK_API = false;

export async function GET(req: Request) {
  const requestUrl = new URL(req.url);
  const date = requestUrl.searchParams.get("date");
  const suffix = date ? `/${encodeURIComponent(date)}` : "";

  if (USE_MOCK_API) {
    return NextResponse.json(
      {
        success: true,
        data: [
          {
            itemId: "",
            name: "test",
            type: "income",
            amountMinor: 500,
            currency: "EUR",
            method: "Payment",
            transactionDate: "2026-12-08"
          }
        ],
      },
      {
        status: 201,
      }
    );
  }
  const res = await fetch(`${env.API_BASE_URL}/v1/finance${suffix}`, {
    headers: {
      "x-api-key": env.API_KEY_WEBSITE!,
      cookie: req.headers.get("cookie") ?? ""
    },
    cache: "no-store"
  });

  return NextResponse.json(await res.json(), {
    status: res.status
  });
}

export async function POST(req: Request) {
  const body = await req.json();

  if (USE_MOCK_API) {
    return NextResponse.json(
      {
        success: true,
        data: body,
      },
      {
        status: 201,
      }
    );
  }

  console.log(body);
  const res = await fetch(`${env.API_BASE_URL}/v1/finance`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.API_KEY_WEBSITE!,
      cookie: req.headers.get("cookie") ?? ""
    },
    body: JSON.stringify(body)
  });

  return NextResponse.json(await res.json(), { 
    status: res.status 
  });
}