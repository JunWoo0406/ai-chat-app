"use client";

import { useCallback, useState } from "react";
import type { McpServerConfig, McpInspectResult } from "@/lib/types";

interface InspectorState {
  loading: boolean;
  result: McpInspectResult | null;
}

export function useMcpInspector() {
  const [state, setState] = useState<InspectorState>({
    loading: false,
    result: null,
  });

  const reset = useCallback(() => {
    setState({ loading: false, result: null });
  }, []);

  const callTool = useCallback(
    async (
      server: McpServerConfig,
      toolName: string,
      args?: Record<string, unknown>
    ) => {
      setState({ loading: true, result: null });
      try {
        const res = await fetch("/api/mcp/call-tool", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ server, toolName, arguments: args }),
        });
        const result: McpInspectResult = await res.json();
        setState({ loading: false, result });
        return result;
      } catch (err) {
        const result: McpInspectResult = {
          success: false,
          error: err instanceof Error ? err.message : "요청 실패",
        };
        setState({ loading: false, result });
        return result;
      }
    },
    []
  );

  const getPrompt = useCallback(
    async (
      server: McpServerConfig,
      promptName: string,
      args?: Record<string, string>
    ) => {
      setState({ loading: true, result: null });
      try {
        const res = await fetch("/api/mcp/get-prompt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ server, promptName, arguments: args }),
        });
        const result: McpInspectResult = await res.json();
        setState({ loading: false, result });
        return result;
      } catch (err) {
        const result: McpInspectResult = {
          success: false,
          error: err instanceof Error ? err.message : "요청 실패",
        };
        setState({ loading: false, result });
        return result;
      }
    },
    []
  );

  const readResource = useCallback(
    async (server: McpServerConfig, uri: string) => {
      setState({ loading: true, result: null });
      try {
        const res = await fetch("/api/mcp/read-resource", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ server, uri }),
        });
        const result: McpInspectResult = await res.json();
        setState({ loading: false, result });
        return result;
      } catch (err) {
        const result: McpInspectResult = {
          success: false,
          error: err instanceof Error ? err.message : "요청 실패",
        };
        setState({ loading: false, result });
        return result;
      }
    },
    []
  );

  return {
    loading: state.loading,
    result: state.result,
    callTool,
    getPrompt,
    readResource,
    reset,
  };
}
