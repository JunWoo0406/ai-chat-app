export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { getMcpPrompt } from "@/lib/mcp-client";
import type { McpGetPromptRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: McpGetPromptRequest;

  try {
    body = await req.json();
  } catch {
    return Response.json(
      { success: false, error: "잘못된 JSON 형식입니다." },
      { status: 400 }
    );
  }

  if (!body.server || !body.promptName) {
    return Response.json(
      { success: false, error: "server와 promptName은 필수입니다." },
      { status: 400 }
    );
  }

  const result = await getMcpPrompt(
    body.server,
    body.promptName,
    body.arguments
  );
  return Response.json(result);
}
