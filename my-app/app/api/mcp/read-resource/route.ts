export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { readMcpResource } from "@/lib/mcp-client";
import type { McpReadResourceRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: McpReadResourceRequest;

  try {
    body = await req.json();
  } catch {
    return Response.json(
      { success: false, error: "잘못된 JSON 형식입니다." },
      { status: 400 }
    );
  }

  if (!body.server || !body.uri) {
    return Response.json(
      { success: false, error: "server와 uri는 필수입니다." },
      { status: 400 }
    );
  }

  const result = await readMcpResource(body.server, body.uri);
  return Response.json(result);
}
