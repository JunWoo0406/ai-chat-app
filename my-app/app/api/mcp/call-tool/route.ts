export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { callMcpTool } from "@/lib/mcp-client";
import type { McpCallToolRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: McpCallToolRequest;

  try {
    body = await req.json();
  } catch {
    return Response.json(
      { success: false, error: "잘못된 JSON 형식입니다." },
      { status: 400 }
    );
  }

  if (!body.server || !body.toolName) {
    return Response.json(
      { success: false, error: "server와 toolName은 필수입니다." },
      { status: 400 }
    );
  }

  const result = await callMcpTool(body.server, body.toolName, body.arguments);
  return Response.json(result);
}
