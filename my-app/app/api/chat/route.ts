import { NextRequest } from "next/server";
import { genai } from "@/lib/gemini";
import type { ChatMessage } from "@/lib/types";
import type { Content } from "@google/genai";
import {
  type McpServerWithTools,
  buildToolMapping,
  toFunctionDeclarations,
  executeTool,
  appendFunctionCallToContents,
} from "@/lib/mcp-tools";

export const runtime = "nodejs";

const MODEL = process.env.LLM_MODEL ?? "gemini-2.5-flash-lite";
const MAX_TOOL_ROUNDS = 10;

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function sseEvent(data: Record<string, unknown>): Uint8Array {
  return encode(`data: ${JSON.stringify(data)}\n\n`);
}

function buildContents(messages: ChatMessage[]): Content[] {
  return messages.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.content }],
  }));
}

export async function POST(req: NextRequest) {
  let messages: ChatMessage[];
  let mcpServers: McpServerWithTools[] | undefined;

  try {
    const body = await req.json();
    messages = body.messages;
    mcpServers = body.mcpServers;

    if (!Array.isArray(messages) || messages.length === 0) {
      return Response.json(
        { error: { code: "INVALID_REQUEST", message: "messages 배열이 필요합니다." } },
        { status: 400 }
      );
    }
  } catch {
    return Response.json(
      { error: { code: "INVALID_REQUEST", message: "요청 본문 파싱에 실패했습니다." } },
      { status: 400 }
    );
  }

  const activeMcpServers = mcpServers ?? [];
  const hasTools = activeMcpServers.length > 0;
  const toolMap = hasTools ? buildToolMapping(activeMcpServers) : new Map();
  const functionDeclarations = hasTools ? toFunctionDeclarations(activeMcpServers) : [];

  console.log(
    `[chat] servers=${activeMcpServers.length}, tools=${functionDeclarations.length}, hasTools=${hasTools}`
  );
  if (hasTools) {
    console.log(
      `[chat] tool names: ${functionDeclarations.map((d) => d.name).join(", ")}`
    );
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        if (!hasTools) {
          await streamPlainResponse(controller, messages);
          return;
        }

        await streamWithToolCalling(
          controller,
          messages,
          functionDeclarations,
          toolMap
        );
      } catch (err) {
        const raw = err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
        const message = parseApiError(raw);
        controller.enqueue(sseEvent({ type: "error", error: message }));
      } finally {
        controller.enqueue(encode("data: [DONE]\n\n"));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

async function streamPlainResponse(
  controller: ReadableStreamDefaultController,
  messages: ChatMessage[]
) {
  const contents = buildContents(messages);
  const response = await genai.models.generateContentStream({
    model: MODEL,
    contents,
  });

  for await (const chunk of response) {
    const text = chunk.text;
    if (text) {
      controller.enqueue(sseEvent({ type: "text", text }));
    }
  }
}

function buildSystemInstruction(
  declarations: import("@google/genai").FunctionDeclaration[]
): string {
  const toolList = declarations
    .map((d) => `- ${d.name}: ${d.description ?? "(설명 없음)"}`)
    .join("\n");
  return [
    "당신은 사용자를 돕는 AI 어시스턴트입니다.",
    "다음 외부 도구(function)를 사용할 수 있습니다. 사용자의 요청이 도구의 기능과 관련되면 반드시 해당 도구를 호출하세요.",
    "도구 없이 직접 답변할 수 있는 경우에도, 실시간 정보가 필요하거나 도구가 더 정확한 결과를 줄 수 있다면 도구를 사용하세요.",
    "",
    "사용 가능한 도구:",
    toolList,
  ].join("\n");
}

async function streamWithToolCalling(
  controller: ReadableStreamDefaultController,
  messages: ChatMessage[],
  functionDeclarations: import("@google/genai").FunctionDeclaration[],
  toolMap: Map<string, { serverConfig: import("@/lib/types").McpServerConfig; serverName: string; tool: import("@/lib/types").McpTool }>
) {
  let contents = buildContents(messages);
  let round = 0;
  const systemInstruction = buildSystemInstruction(functionDeclarations);

  while (round < MAX_TOOL_ROUNDS) {
    round++;

    console.log(`[chat] tool-calling round ${round}/${MAX_TOOL_ROUNDS}`);

    const response = await genai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations }],
      },
    });

    const functionCalls = response.functionCalls;
    console.log(
      `[chat] functionCalls: ${functionCalls?.length ?? 0}`,
      functionCalls?.map((fc) => fc.name)
    );

    if (!functionCalls || functionCalls.length === 0) {
      const text = response.text;
      if (text) {
        controller.enqueue(sseEvent({ type: "text", text }));
      }
      return;
    }

    const functionResults: {
      id: string;
      name: string;
      response: Record<string, unknown>;
    }[] = [];

    for (const fc of functionCalls) {
      const toolCallId = fc.id ?? crypto.randomUUID();
      const name = fc.name ?? "unknown";
      const args = (fc.args ?? {}) as Record<string, unknown>;
      const mapping = toolMap.get(name);
      const serverName = mapping?.serverName ?? "unknown";

      controller.enqueue(
        sseEvent({
          type: "tool_start",
          toolCallId,
          name,
          serverName,
          args,
        })
      );

      const { result, isError } = await executeTool(name, args, toolMap);

      controller.enqueue(
        sseEvent({
          type: "tool_end",
          toolCallId,
          name,
          serverName,
          result,
          isError,
        })
      );

      functionResults.push({
        id: toolCallId,
        name,
        response: result,
      });
    }

    contents = appendFunctionCallToContents(
      contents,
      functionCalls.map((fc) => ({
        name: fc.name ?? "unknown",
        id: fc.id,
        args: fc.args as Record<string, unknown> | undefined,
      })),
      functionResults
    );
  }

  controller.enqueue(
    sseEvent({
      type: "error",
      error: "도구 호출 최대 횟수를 초과했습니다.",
    })
  );
}

function parseApiError(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    const code = parsed?.error?.code;
    const msg = parsed?.error?.message;
    if (code === 429) return "API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.";
    if (code === 401 || code === 403) return "API 인증에 실패했습니다. API 키를 확인해주세요.";
    if (msg) return String(msg);
  } catch {
    // not JSON
  }
  if (raw.includes("429")) return "API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.";
  return raw;
}
