import type { Metadata } from "next";
import { McpSettingsPage } from "@/components/mcp-settings-page";

export const metadata: Metadata = {
  title: "MCP 서버 설정",
  description: "MCP 서버를 추가하고 관리합니다.",
};

export default function SettingsPage() {
  return (
    <div className="flex h-full flex-col">
      <McpSettingsPage />
    </div>
  );
}
