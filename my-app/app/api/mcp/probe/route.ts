export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { probeMcpServer } from "@/lib/mcp-client";
import type { McpServerConfig } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: McpServerConfig;

  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: { code: "INVALID_REQUEST", message: "잘못된 JSON 형식입니다." } },
      { status: 400 }
    );
  }

  if (!body.transportType || !body.name) {
    return Response.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: "transportType과 name은 필수입니다.",
        },
      },
      { status: 400 }
    );
  }

  if (
    body.transportType === "streamable-http" &&
    !body.httpConfig?.url
  ) {
    return Response.json(
      {
        error: { code: "INVALID_REQUEST", message: "HTTP 서버 URL이 필요합니다." },
      },
      { status: 400 }
    );
  }

  if (body.transportType === "stdio" && !body.stdioConfig?.command) {
    return Response.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: "stdio 서버 command가 필요합니다.",
        },
      },
      { status: 400 }
    );
  }

  const result = await probeMcpServer(body);
  return Response.json(result);
}
