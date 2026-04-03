"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { McpServerConfig, McpTransportType } from "@/lib/types";
import type { McpServerFormData } from "@/hooks/use-mcp-servers";

interface KeyValuePair {
  key: string;
  value: string;
}

interface McpServerFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: McpServerFormData) => void;
  initialData?: McpServerConfig;
}

function toKeyValuePairs(record?: Record<string, string>): KeyValuePair[] {
  if (!record) return [];
  return Object.entries(record).map(([key, value]) => ({ key, value }));
}

interface FormBodyProps {
  initialData?: McpServerConfig;
  onClose: () => void;
  onSubmit: (data: McpServerFormData) => void;
}

function FormBody({ initialData, onClose, onSubmit }: FormBodyProps) {
  const isEdit = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? "");
  const [transportType, setTransportType] = useState<McpTransportType>(
    initialData?.transportType ?? "streamable-http"
  );

  const [url, setUrl] = useState(
    initialData?.transportType === "streamable-http"
      ? (initialData?.httpConfig?.url ?? "")
      : ""
  );
  const [headers, setHeaders] = useState<KeyValuePair[]>(
    initialData?.transportType === "streamable-http"
      ? toKeyValuePairs(initialData?.httpConfig?.headers)
      : []
  );

  const [command, setCommand] = useState(
    initialData?.transportType === "stdio"
      ? (initialData?.stdioConfig?.command ?? "")
      : ""
  );
  const [argsInput, setArgsInput] = useState(
    initialData?.transportType === "stdio"
      ? (initialData?.stdioConfig?.args ?? []).join(" ")
      : ""
  );
  const [env, setEnv] = useState<KeyValuePair[]>(
    initialData?.transportType === "stdio"
      ? toKeyValuePairs(initialData?.stdioConfig?.env)
      : []
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "이름을 입력하세요.";
    if (transportType === "streamable-http" && !url.trim()) {
      next.url = "URL을 입력하세요.";
    }
    if (transportType === "stdio" && !command.trim()) {
      next.command = "Command를 입력하세요.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;

    const parsedArgs = argsInput
      .split(/\s+/)
      .map((a) => a.trim())
      .filter(Boolean);

    const data: McpServerFormData = {
      name: name.trim(),
      transportType,
      ...(transportType === "streamable-http"
        ? { url: url.trim(), headers }
        : { command: command.trim(), args: parsedArgs, env }),
    };

    onSubmit(data);
    onClose();
  }

  function addKeyValue(
    setter: React.Dispatch<React.SetStateAction<KeyValuePair[]>>
  ) {
    setter((prev) => [...prev, { key: "", value: "" }]);
  }

  function removeKeyValue(
    index: number,
    setter: React.Dispatch<React.SetStateAction<KeyValuePair[]>>
  ) {
    setter((prev) => prev.filter((_, i) => i !== index));
  }

  function updateKeyValue(
    index: number,
    field: "key" | "value",
    val: string,
    setter: React.Dispatch<React.SetStateAction<KeyValuePair[]>>
  ) {
    setter((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: val } : item))
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEdit ? "MCP 서버 수정" : "MCP 서버 추가"}
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-4 py-2">
        {/* 이름 */}
        <div className="space-y-1.5">
          <Label htmlFor="server-name">서버 이름 *</Label>
          <Input
            id="server-name"
            placeholder="예: 파일시스템 서버"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name}</p>
          )}
        </div>

        {/* Transport 타입 */}
        <div className="space-y-1.5">
          <Label>Transport 타입 *</Label>
          <Select
            value={transportType}
            onValueChange={(v) => setTransportType(v as McpTransportType)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="streamable-http">Streamable HTTP</SelectItem>
              <SelectItem value="stdio">stdio</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Streamable HTTP 전용 필드 */}
        {transportType === "streamable-http" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="server-url">URL *</Label>
              <Input
                id="server-url"
                placeholder="https://example.com/mcp"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              {errors.url && (
                <p className="text-xs text-destructive">{errors.url}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>헤더 (선택)</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => addKeyValue(setHeaders)}
                  className="h-7 gap-1 text-xs"
                >
                  <Plus size={12} />
                  추가
                </Button>
              </div>
              {headers.map((h, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    placeholder="Key"
                    value={h.key}
                    onChange={(e) =>
                      updateKeyValue(i, "key", e.target.value, setHeaders)
                    }
                    className="flex-1"
                  />
                  <Input
                    placeholder="Value"
                    value={h.value}
                    onChange={(e) =>
                      updateKeyValue(i, "value", e.target.value, setHeaders)
                    }
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => removeKeyValue(i, setHeaders)}
                  >
                    <X size={14} />
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* stdio 전용 필드 */}
        {transportType === "stdio" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="server-command">Command *</Label>
              <Input
                id="server-command"
                placeholder="예: npx"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
              />
              {errors.command && (
                <p className="text-xs text-destructive">{errors.command}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="server-args">Args (선택, 공백 구분)</Label>
              <Input
                id="server-args"
                placeholder="예: -y @modelcontextprotocol/server-filesystem /path"
                value={argsInput}
                onChange={(e) => setArgsInput(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>환경 변수 (선택)</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => addKeyValue(setEnv)}
                  className="h-7 gap-1 text-xs"
                >
                  <Plus size={12} />
                  추가
                </Button>
              </div>
              {env.map((envItem, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    placeholder="KEY"
                    value={envItem.key}
                    onChange={(ev) =>
                      updateKeyValue(i, "key", ev.target.value, setEnv)
                    }
                    className="flex-1 font-mono text-xs"
                  />
                  <Input
                    placeholder="value"
                    value={envItem.value}
                    onChange={(ev) =>
                      updateKeyValue(i, "value", ev.target.value, setEnv)
                    }
                    className="flex-1 font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => removeKeyValue(i, setEnv)}
                  >
                    <X size={14} />
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose}>
          취소
        </Button>
        <Button onClick={handleSubmit}>{isEdit ? "저장" : "추가"}</Button>
      </DialogFooter>
    </>
  );
}

export function McpServerForm({
  open,
  onClose,
  onSubmit,
  initialData,
}: McpServerFormProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {/* key로 remount하여 초기값을 올바르게 반영 */}
        {open && (
          <FormBody
            key={initialData?.id ?? "new"}
            initialData={initialData}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
