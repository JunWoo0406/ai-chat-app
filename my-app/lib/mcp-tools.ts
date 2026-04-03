import "server-only";

import {
  createPartFromFunctionCall,
  createPartFromFunctionResponse,
  type FunctionDeclaration,
  type Content,
  type Part,
} from "@google/genai";
import { callMcpTool } from "./mcp-client";
import type { McpServerConfig, McpTool } from "./types";

export interface McpServerWithTools {
  config: McpServerConfig;
  tools: McpTool[];
}

interface ToolMapping {
  serverConfig: McpServerConfig;
  serverName: string;
  tool: McpTool;
}

export interface ToolExecutionEvent {
  type: "tool_start" | "tool_end";
  toolCallId: string;
  name: string;
  serverName: string;
  args?: Record<string, unknown>;
  result?: unknown;
  isError?: boolean;
}

export function buildToolMapping(
  servers: McpServerWithTools[]
): Map<string, ToolMapping> {
  const map = new Map<string, ToolMapping>();
  for (const server of servers) {
    for (const tool of server.tools) {
      map.set(tool.name, {
        serverConfig: server.config,
        serverName: server.config.name,
        tool,
      });
    }
  }
  return map;
}

export function toFunctionDeclarations(
  servers: McpServerWithTools[]
): FunctionDeclaration[] {
  const declarations: FunctionDeclaration[] = [];
  for (const server of servers) {
    for (const tool of server.tools) {
      declarations.push({
        name: tool.name,
        description: tool.description,
        parametersJsonSchema: tool.inputSchema as Record<string, unknown> | undefined,
      });
    }
  }
  return declarations;
}

export async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  toolMap: Map<string, ToolMapping>
): Promise<{ result: Record<string, unknown>; isError: boolean }> {
  const mapping = toolMap.get(toolName);
  if (!mapping) {
    return {
      result: { error: `Unknown tool: ${toolName}` },
      isError: true,
    };
  }

  const mcpResult = await callMcpTool(mapping.serverConfig, toolName, args);

  if (!mcpResult.success) {
    return {
      result: { error: mcpResult.error ?? "Tool execution failed" },
      isError: true,
    };
  }

  if (typeof mcpResult.data === "object" && mcpResult.data !== null) {
    return { result: mcpResult.data as Record<string, unknown>, isError: false };
  }

  return {
    result: { output: mcpResult.data ?? "No output" },
    isError: false,
  };
}

export function appendFunctionCallToContents(
  contents: Content[],
  functionCalls: { name: string; id?: string; args?: Record<string, unknown> }[],
  functionResults: { id: string; name: string; response: Record<string, unknown> }[]
): Content[] {
  const callParts: Part[] = functionCalls.map((fc) =>
    createPartFromFunctionCall(fc.name, fc.args ?? {})
  );

  const responseParts: Part[] = functionResults.map((fr) =>
    createPartFromFunctionResponse(fr.id, fr.name, fr.response)
  );

  return [
    ...contents,
    { role: "model", parts: callParts },
    { role: "user", parts: responseParts },
  ];
}
