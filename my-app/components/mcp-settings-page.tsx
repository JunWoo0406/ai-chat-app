"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Server, Plug, Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { McpServerList } from "@/components/mcp-server-list";
import { McpServerForm } from "@/components/mcp-server-form";
import { useMcpServers } from "@/hooks/use-mcp-servers";
import { useMcpConnection } from "@/hooks/use-mcp-connection";
import type { McpServerConfig } from "@/lib/types";
import type { McpServerFormData } from "@/hooks/use-mcp-servers";

export function McpSettingsPage() {
  const { servers, addServer, updateServer, deleteServer, toggleServer } =
    useMcpServers();
  const { connectionMap, probe, probeAll } = useMcpConnection();

  const [formOpen, setFormOpen] = useState(false);
  const [editingServer, setEditingServer] = useState<
    McpServerConfig | undefined
  >(undefined);

  function handleOpenAdd() {
    setEditingServer(undefined);
    setFormOpen(true);
  }

  function handleOpenEdit(server: McpServerConfig) {
    setEditingServer(server);
    setFormOpen(true);
  }

  function handleClose() {
    setFormOpen(false);
    setEditingServer(undefined);
  }

  function handleSubmit(data: McpServerFormData) {
    if (editingServer) {
      updateServer(editingServer.id, data);
    } else {
      addServer(data);
    }
  }

  const enabledCount = servers.filter((s) => s.enabled).length;
  const isAnyConnecting = Object.values(connectionMap).some(
    (s) => s.status === "connecting"
  );

  return (
    <div className="flex h-full flex-col">
      {/* 헤더 */}
      <header className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            aria-label="채팅으로 돌아가기"
            className={
              buttonVariants({ variant: "ghost", size: "icon" }) + " h-8 w-8"
            }
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600">
            <Server size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              MCP 서버 설정
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {servers.length === 0
                ? "등록된 서버 없음"
                : `${servers.length}개 등록됨 · ${enabledCount}개 활성`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {enabledCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={isAnyConnecting}
              onClick={() => probeAll(servers)}
            >
              {isAnyConnecting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Plug size={14} />
              )}
              전체 연결 테스트
            </Button>
          )}
          <Button size="sm" className="gap-1.5" onClick={handleOpenAdd}>
            <Plus size={14} />
            서버 추가
          </Button>
        </div>
      </header>

      {/* 본문 */}
      <main className="flex-1 overflow-y-auto bg-gray-50 px-4 py-6 dark:bg-gray-950">
        <div className="mx-auto max-w-2xl">
          <McpServerList
            servers={servers}
            onEdit={handleOpenEdit}
            onDelete={deleteServer}
            onToggle={toggleServer}
            connectionMap={connectionMap}
            onConnect={probe}
          />
        </div>
      </main>

      {/* 추가/수정 폼 다이얼로그 */}
      <McpServerForm
        open={formOpen}
        onClose={handleClose}
        onSubmit={handleSubmit}
        initialData={editingServer}
      />
    </div>
  );
}
