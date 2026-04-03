# MCP Chat App — Project Rules

## Project Context & Operations

**Goal:** AI 채팅 앱 (MCP Host & Client). Next.js App Router 단일 프레임워크로 FE/BE 통합. Gemini API 기반 LLM 스트리밍, MCP 서버 연동, Supabase(PostgreSQL) 기반 데이터 영속화.

**Tech Stack:** Next.js 16 (App Router) / React 19 / TypeScript 5 / Tailwind CSS v4 / shadcn/ui / Lucide / Gemini API / Supabase (supabase-js)

**Operational Commands:**
- `pnpm dev` — 개발 서버 실행 (localhost:3000)
- `pnpm build` — 프로덕션 빌드
- `pnpm start` — 프로덕션 서버 실행
- `pnpm lint` — ESLint 검사
- `pnpm typecheck` — TypeScript 타입 검사
- `pnpm format` — 코드 포맷팅

**Environment Variables (`.env.local`):**
- `GEMINI_API_KEY` — Gemini API 인증 키 (필수)
- `LLM_MODEL` — 사용할 모델명 (선택, 기본값 설정 권장)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase 프로젝트 API URL (필수)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase 공개 anon 키 (필수)

---

## Golden Rules

**Immutable (절대 불변):**
- API 키 및 시크릿을 클라이언트 번들에 포함하거나 리포지토리에 커밋하지 않는다.
- 외부 API(Gemini, MCP) 직접 호출은 반드시 서버 사이드(Route Handler / Server Action)에서만 수행한다.
- AI는 DB 또는 저장소를 직접 변경하지 않는다. 변경은 사용자가 수행한다.
- 모든 파일은 500 LOC 이하로 유지한다.

**Do's:**
- 공식 SDK 및 라이브러리 최신 안정 버전을 사용한다.
- 서버 컴포넌트와 클라이언트 컴포넌트를 명확히 분리한다 (`"use client"` 최소화).
- 단일 책임 원칙(SRP)을 준수하고 공용 유틸/훅/컴포넌트로 분리한다.
- 스트리밍 응답은 SSE(Server-Sent Events) 방식으로 구현하고 AbortController로 취소를 지원한다.
- 에러는 통일된 에러 코드/메시지 형식으로 변환해 클라이언트에 전달한다.
- Supabase 테이블 스키마 변경 시 `apply_migration` MCP 도구를 사용한다.
- DB 컬럼은 `snake_case`, TypeScript 인터페이스는 `camelCase`를 유지하고 변환 헬퍼를 사용한다.

**Don'ts:**
- 클라이언트 컴포넌트에서 Gemini/MCP API를 직접 호출하지 않는다.
- `any` 타입 사용을 지양한다. 불가피할 경우 주석으로 사유를 명시한다.
- 전역 상태 관리 라이브러리(Zustand, Redux 등)를 MVP 단계에서 도입하지 않는다.
- Supabase 이외의 서버 DB/ORM을 도입하지 않는다.
- 환경 변수를 하드코딩하지 않는다.

---

## Standards & References

**Code Conventions:**
- 파일/폴더명: `kebab-case`. 컴포넌트명: `PascalCase`. 함수/변수명: `camelCase`.
- 컴포넌트 파일: `.tsx`. 유틸/훅 파일: `.ts`.
- Named export 우선. `default export`는 Next.js 페이지/레이아웃에만 사용.
- 훅은 `hooks/` 디렉토리에, 유틸은 `lib/` 디렉토리에 위치.
- 컴포넌트는 `components/` 디렉토리에 위치. shadcn/ui 컴포넌트는 `components/ui/`에 위치.

**Git & Commit:**
- 커밋 메시지: `type(scope): 설명` (예: `feat(chat): 스트리밍 응답 구현`)
- type: `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `test`

**Maintenance Policy:**
- 규칙과 실제 코드 구현 간 괴리가 발생하면 즉시 이 파일 업데이트를 제안한다.
- 새로운 디렉토리에 고유한 컨텍스트가 발생하면 해당 경로에 `AGENTS.md`를 추가한다.

---

## Context Map

- **[App Router 페이지/레이아웃/API Routes](./app/AGENTS.md)** — Next.js App Router 구조, Route Handler(SSE), 페이지 및 레이아웃 작업 시.
- **[UI 컴포넌트 (components/)](./components/AGENTS.md)** — shadcn/ui 컴포넌트, 채팅 버블, 입력창, MCP 결과 카드 등 UI 작업 시.
- **[커스텀 훅 (hooks/)](./hooks/AGENTS.md)** — 채팅 상태, 스트리밍 제어, MCP 서버 관리 등 클라이언트 상태 및 훅 작업 시.
- **[유틸 및 서비스 (lib/)](./lib/AGENTS.md)** — Gemini API 클라이언트, MCP 연동 유틸, 에러 처리, 타입 정의 작업 시.
