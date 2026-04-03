import "server-only";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type {
  McpServerConfig,
  McpProbeResult,
  McpCapabilities,
  McpInspectResult,
} from "./types";

const TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`타임아웃: ${ms}ms 내에 응답이 없습니다.`)),
      ms
    );
    promise
      .then(resolve)
      .catch(reject)
      .finally(() => clearTimeout(timer));
  });
}

type TransportType = StreamableHTTPClientTransport | StdioClientTransport;

interface McpClientHandle {
  client: Client;
  transport: TransportType;
}

async function createMcpClient(
  config: McpServerConfig
): Promise<McpClientHandle> {
  const client = new Client({ name: "mcp-chat-app", version: "1.0.0" });
  let transport: TransportType;

  if (config.transportType === "streamable-http") {
    const url = config.httpConfig?.url;
    if (!url) throw new Error("HTTP URL이 설정되지 않았습니다.");

    const headers: Record<string, string> = {};
    if (config.httpConfig?.headers) {
      Object.assign(headers, config.httpConfig.headers);
    }

    transport = new StreamableHTTPClientTransport(new URL(url), {
      requestInit: { headers },
    });
  } else {
    const command = config.stdioConfig?.command;
    if (!command) throw new Error("Command가 설정되지 않았습니다.");

    transport = new StdioClientTransport({
      command,
      args: config.stdioConfig?.args ?? [],
      env: { ...getFilteredEnv(), ...(config.stdioConfig?.env ?? {}) },
      stderr: "pipe",
    });
  }

  await withTimeout(client.connect(transport), TIMEOUT_MS);
  return { client, transport };
}

async function closeMcpClient(
  handle: McpClientHandle,
  transportType: McpServerConfig["transportType"]
) {
  try {
    if (
      transportType === "streamable-http" &&
      handle.transport instanceof StreamableHTTPClientTransport
    ) {
      await handle.transport.terminateSession().catch(() => {});
    }
    await handle.client.close();
  } catch {
    // cleanup 실패 무시
  }
}

export async function probeMcpServer(
  config: McpServerConfig
): Promise<McpProbeResult> {
  let handle: McpClientHandle | undefined;

  try {
    handle = await createMcpClient(config);

    const [toolsResult, promptsResult, resourcesResult] =
      await Promise.allSettled([
        handle.client.listTools(),
        handle.client.listPrompts(),
        handle.client.listResources(),
      ]);

    const capabilities: McpCapabilities = {
      tools:
        toolsResult.status === "fulfilled"
          ? toolsResult.value.tools.map((t) => ({
              name: t.name,
              description: t.description,
              inputSchema: t.inputSchema,
            }))
          : [],
      prompts:
        promptsResult.status === "fulfilled"
          ? promptsResult.value.prompts.map((p) => ({
              name: p.name,
              description: p.description,
              arguments: p.arguments,
            }))
          : [],
      resources:
        resourcesResult.status === "fulfilled"
          ? resourcesResult.value.resources.map((r) => ({
              uri: r.uri,
              name: r.name,
              description: r.description,
              mimeType: r.mimeType,
            }))
          : [],
    };

    return { status: "connected", capabilities };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "알 수 없는 연결 오류";
    return { status: "error", error: message };
  } finally {
    if (handle) await closeMcpClient(handle, config.transportType);
  }
}

export async function callMcpTool(
  config: McpServerConfig,
  toolName: string,
  args?: Record<string, unknown>
): Promise<McpInspectResult> {
  let handle: McpClientHandle | undefined;

  try {
    handle = await createMcpClient(config);
    const result = await handle.client.callTool({
      name: toolName,
      arguments: args ?? {},
    });
    return { success: !result.isError, data: result.content };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tool 실행 오류";
    return { success: false, error: message };
  } finally {
    if (handle) await closeMcpClient(handle, config.transportType);
  }
}

export async function getMcpPrompt(
  config: McpServerConfig,
  promptName: string,
  args?: Record<string, string>
): Promise<McpInspectResult> {
  let handle: McpClientHandle | undefined;

  try {
    handle = await createMcpClient(config);
    const result = await handle.client.getPrompt({
      name: promptName,
      arguments: args ?? {},
    });
    return { success: true, data: result.messages };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Prompt 조회 오류";
    return { success: false, error: message };
  } finally {
    if (handle) await closeMcpClient(handle, config.transportType);
  }
}

export async function readMcpResource(
  config: McpServerConfig,
  uri: string
): Promise<McpInspectResult> {
  let handle: McpClientHandle | undefined;

  try {
    handle = await createMcpClient(config);
    const result = await handle.client.readResource({ uri });
    return { success: true, data: result.contents };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Resource 읽기 오류";
    return { success: false, error: message };
  } finally {
    if (handle) await closeMcpClient(handle, config.transportType);
  }
}

function getFilteredEnv(): Record<string, string> {
  const safe: Record<string, string> = {};
  const allow = [
    "PATH",
    "HOME",
    "USERPROFILE",
    "SYSTEMROOT",
    "COMSPEC",
    "SHELL",
    "TERM",
    "LANG",
    "TMPDIR",
    "TEMP",
    "TMP",
    "NODE_ENV",
    "APPDATA",
    "LOCALAPPDATA",
    "PROGRAMFILES",
    "PROGRAMFILES(X86)",
    "WINDIR",
  ];
  for (const key of allow) {
    if (process.env[key]) safe[key] = process.env[key]!;
  }
  return safe;
}
