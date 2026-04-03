"use client";

import { useState, useRef, useEffect } from "react";
import { SquarePen, Trash2, Pencil } from "lucide-react";
import type { ChatSession } from "@/lib/types";

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "방금 전";
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  if (day === 1) return "어제";
  return `${day}일 전`;
}

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
}

export function ChatSidebar({
  sessions,
  activeSessionId,
  onSelect,
  onCreate,
  onDelete,
  onRename,
}: ChatSidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingId]);

  const startEdit = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditValue(session.title);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const trimmed = editValue.trim();
    if (trimmed) {
      onRename(editingId, trimmed);
    }
    setEditingId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  return (
    <aside className="flex h-full w-60 flex-shrink-0 flex-col border-r border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900">
      {/* 새 채팅 버튼 */}
      <div className="p-3">
        <button
          onClick={onCreate}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          <SquarePen size={14} />
          새 채팅
        </button>
      </div>

      {/* 세션 목록 */}
      <nav className="flex-1 overflow-y-auto px-2 pb-3">
        {sessions.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-gray-400 dark:text-gray-500">
            대화 기록이 없습니다
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const isEditing = editingId === session.id;

              return (
                <li key={session.id}>
                  <div
                    className={`group flex items-center rounded-lg px-3 py-2 transition-colors ${
                      isEditing
                        ? "bg-blue-50 dark:bg-blue-900/20"
                        : isActive
                        ? "bg-blue-100 dark:bg-blue-900/40 cursor-pointer"
                        : "hover:bg-gray-200 dark:hover:bg-gray-700/60 cursor-pointer"
                    }`}
                    onClick={() => {
                      if (!isEditing) onSelect(session.id);
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <input
                          ref={inputRef}
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitEdit();
                            if (e.key === "Escape") cancelEdit();
                          }}
                          onBlur={commitEdit}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full rounded border border-blue-400 bg-white px-1.5 py-0.5 text-sm text-gray-900 outline-none focus:ring-1 focus:ring-blue-500 dark:border-blue-500 dark:bg-gray-800 dark:text-gray-100"
                          maxLength={60}
                        />
                      ) : (
                        <>
                          <p
                            className={`truncate text-sm font-medium leading-5 ${
                              isActive
                                ? "text-blue-700 dark:text-blue-300"
                                : "text-gray-800 dark:text-gray-200"
                            }`}
                            onDoubleClick={(e) => startEdit(session, e)}
                            title="더블클릭으로 이름 변경"
                          >
                            {session.title}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                            {relativeTime(session.updatedAt)}
                          </p>
                        </>
                      )}
                    </div>

                    {/* 액션 버튼: 이름 변경 + 삭제 */}
                    {!isEditing && (
                      <div className="ml-1 flex flex-shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          onClick={(e) => startEdit(session, e)}
                          className="rounded p-1 text-gray-400 hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-900/40 dark:hover:text-blue-400"
                          aria-label="이름 변경"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(session.id);
                          }}
                          className="rounded p-1 text-gray-400 hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-900/40 dark:hover:text-red-400"
                          aria-label="대화 삭제"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </aside>
  );
}
