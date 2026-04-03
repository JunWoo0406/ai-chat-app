"use client";

import { useState } from "react";
import {
  Pencil,
  Trash2,
  Globe,
  Terminal,
  Plug,
  Loader2,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { McpServerCapabilities } from "@/components/mcp-server-capabilities";
import {
  McpInspectorDialog,
  type InspectorTarget,
  type InspectorMode,
} from "@/components/mcp-inspector-dialog";
import type {
  McpServerConfig,
  McpTool,
  McpPrompt,
  McpResource,
} from "@/lib/types";
import type { ConnectionState, ConnectionMap } from "@/hooks/use-mcp-connection";

interface McpServerListProps {
  servers: McpServerConfig[];
  onEdit: (server: McpServerConfig) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  connectionMap: ConnectionMap;
  onConnect: (server: McpServerConfig) => void;
}

function TransportBadge({ type }: { type: McpServerConfig["transportType"] }) {
  if (type === "streamable-http") {
    return (
      <Badge
        variant="secondary"
        className="gap-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
      >
        <Globe size={10} />
        HTTP
      </Badge>
    );
  }
  return (
    <Badge
      variant="secondary"
      className="gap-1 bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
    >
      <Terminal size={10} />
      stdio
    </Badge>
  );
}

function StatusIndicator({ state }: { state: ConnectionState }) {
  switch (state.status) {
    case "connecting":
      return (
        <span className="flex items-center gap-1 text-[11px] text-yellow-600 dark:text-yellow-400">
          <Loader2 size={12} className="animate-spin" />
          연결 중...
        </span>
      );
    case "connected":
      return (
        <span className="flex items-center gap-1 text-[11px] text-green-600 dark:text-green-400">
          <CheckCircle2 size={12} />
          연결됨
        </span>
      );
    case "error":
      return (
        <span
          className="flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400"
          title={state.error}
        >
          <XCircle size={12} />
          오류
        </span>
      );
    default:
      return (
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-gray-300 dark:bg-gray-600" />
          연결 안됨
        </span>
      );
  }
}

function ServerSubtitle({ server }: { server: McpServerConfig }) {
  if (server.transportType === "streamable-http") {
    return (
      <span className="truncate font-mono text-xs text-muted-foreground">
        {server.httpConfig?.url ?? "URL 미설정"}
      </span>
    );
  }
  const cmd = server.stdioConfig?.command ?? "";
  const argStr = (server.stdioConfig?.args ?? []).join(" ");
  return (
    <span className="truncate font-mono text-xs text-muted-foreground">
      {argStr ? `${cmd} ${argStr}` : cmd || "Command 미설정"}
    </span>
  );
}

const DEFAULT_STATE: ConnectionState = { status: "idle" };

export function McpServerList({
  servers,
  onEdit,
  onDelete,
  onToggle,
  connectionMap,
  onConnect,
}: McpServerListProps) {
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorServer, setInspectorServer] =
    useState<McpServerConfig | null>(null);
  const [inspectorTarget, setInspectorTarget] =
    useState<InspectorTarget | null>(null);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleInspect(
    server: McpServerConfig,
    mode: InspectorMode,
    item: McpTool | McpPrompt | McpResource
  ) {
    setInspectorServer(server);
    setInspectorTarget({ mode, item });
    setInspectorOpen(true);
  }

  function handleInspectorClose() {
    setInspectorOpen(false);
    setInspectorTarget(null);
    setInspectorServer(null);
  }

  if (servers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 py-16 text-center dark:border-gray-700">
        <Globe size={32} className="mb-3 text-muted-foreground opacity-50" />
        <p className="text-sm font-medium text-muted-foreground">
          등록된 MCP 서버가 없습니다
        </p>
        <p className="mt-1 text-xs text-muted-foreground opacity-70">
          우측 상단의 &apos;서버 추가&apos; 버튼을 눌러 시작하세요
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {servers.map((server) => {
          const connState = connectionMap[server.id] ?? DEFAULT_STATE;
          const isConnecting = connState.status === "connecting";
          const isConnected = connState.status === "connected";
          const hasCapabilities = isConnected && connState.capabilities;
          const isExpanded = expandedIds.has(server.id);

          return (
            <Card
              key={server.id}
              className={
                server.enabled ? "" : "opacity-60 transition-opacity"
              }
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="truncate text-sm">
                        {server.name}
                      </CardTitle>
                      <TransportBadge type={server.transportType} />
                      <StatusIndicator state={connState} />
                    </div>
                    <CardDescription className="mt-1 flex items-center gap-1">
                      <ServerSubtitle server={server} />
                    </CardDescription>
                    {connState.status === "error" && connState.error && (
                      <p className="mt-1 text-[11px] text-red-500 dark:text-red-400">
                        {connState.error}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      disabled={isConnecting || !server.enabled}
                      onClick={() => onConnect(server)}
                    >
                      {isConnecting ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Plug size={12} />
                      )}
                      {isConnecting ? "연결 중" : "연결 테스트"}
                    </Button>
                    <Switch
                      checked={server.enabled}
                      onCheckedChange={() => onToggle(server.id)}
                      aria-label={
                        server.enabled ? "서버 비활성화" : "서버 활성화"
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => onEdit(server)}
                      aria-label="서버 수정"
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTargetId(server.id)}
                      aria-label="서버 삭제"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {hasCapabilities && (
                <CardContent className="pt-0">
                  <button
                    onClick={() => toggleExpand(server.id)}
                    className="flex w-full items-center justify-between rounded-md py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>
                      {connState.capabilities!.tools.length} tools
                      {" / "}
                      {connState.capabilities!.prompts.length} prompts
                      {" / "}
                      {connState.capabilities!.resources.length} resources
                    </span>
                    {isExpanded ? (
                      <ChevronUp size={14} />
                    ) : (
                      <ChevronDown size={14} />
                    )}
                  </button>
                  {isExpanded && (
                    <div className="mt-2">
                      <McpServerCapabilities
                        capabilities={connState.capabilities!}
                        onInspect={(mode, item) =>
                          handleInspect(server, mode, item)
                        }
                      />
                    </div>
                  )}
                </CardContent>
              )}

              {!hasCapabilities && (
                <>
                  {server.transportType === "streamable-http" &&
                    server.httpConfig?.headers &&
                    Object.keys(server.httpConfig.headers).length > 0 && (
                      <CardContent className="pt-0">
                        <p className="text-xs text-muted-foreground">
                          헤더:{" "}
                          {Object.keys(server.httpConfig.headers)
                            .slice(0, 3)
                            .join(", ")}
                          {Object.keys(server.httpConfig.headers).length > 3 &&
                            ` 외 ${Object.keys(server.httpConfig.headers).length - 3}개`}
                        </p>
                      </CardContent>
                    )}
                  {server.transportType === "stdio" &&
                    server.stdioConfig?.env &&
                    Object.keys(server.stdioConfig.env).length > 0 && (
                      <CardContent className="pt-0">
                        <p className="text-xs text-muted-foreground">
                          환경변수:{" "}
                          {Object.keys(server.stdioConfig.env)
                            .slice(0, 3)
                            .join(", ")}
                          {Object.keys(server.stdioConfig.env).length > 3 &&
                            ` 외 ${Object.keys(server.stdioConfig.env).length - 3}개`}
                        </p>
                      </CardContent>
                    )}
                </>
              )}
            </Card>
          );
        })}
      </div>

      <AlertDialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => !open && setDeleteTargetId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>서버를 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다. 서버 설정이 영구적으로 삭제됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteTargetId) {
                  onDelete(deleteTargetId);
                  setDeleteTargetId(null);
                }
              }}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {inspectorServer && (
        <McpInspectorDialog
          open={inspectorOpen}
          onClose={handleInspectorClose}
          server={inspectorServer}
          target={inspectorTarget}
        />
      )}
    </>
  );
}
