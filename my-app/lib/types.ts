export type MessagePart =
  | { type: "text"; text: string }
  | {
      type: "tool_call";
      toolCallId: string;
      name: string;
      serverName: string;
      args: Record<string, unknown>;
    }
  | {
      type: "tool_result";
      toolCallId: string;
      name: string;
      result: unknown;
      isError?: boolean;
    };

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  parts?: MessagePart[];
  createdAt: number;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export type McpTransportType = "streamable-http" | "stdio";

export interface McpHttpConfig {
  url: string;
  headers?: Record<string, string>;
}

export interface McpStdioConfig {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface McpServerConfig {
  id: string;
  name: string;
  transportType: McpTransportType;
  httpConfig?: McpHttpConfig;
  stdioConfig?: McpStdioConfig;
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export type McpConnectionStatus = "idle" | "connecting" | "connected" | "error";

export interface McpTool {
  name: string;
  description?: string;
  inputSchema?: unknown;
}

export interface McpPrompt {
  name: string;
  description?: string;
  arguments?: { name: string; description?: string; required?: boolean }[];
}

export interface McpResource {
  uri: string;
  name?: string;
  description?: string;
  mimeType?: string;
}

export interface McpCapabilities {
  tools: McpTool[];
  prompts: McpPrompt[];
  resources: McpResource[];
}

export interface McpProbeResult {
  status: "connected" | "error";
  capabilities?: McpCapabilities;
  error?: string;
}

export interface McpInspectRequest {
  server: McpServerConfig;
}

export interface McpCallToolRequest extends McpInspectRequest {
  toolName: string;
  arguments?: Record<string, unknown>;
}

export interface McpGetPromptRequest extends McpInspectRequest {
  promptName: string;
  arguments?: Record<string, string>;
}

export interface McpReadResourceRequest extends McpInspectRequest {
  uri: string;
}

export interface McpInspectResult {
  success: boolean;
  data?: unknown;
  error?: string;
}
