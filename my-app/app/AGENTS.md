# App Router Module Rules

## Module Context

Next.js App Router 디렉토리. 페이지, 레이아웃, Route Handler(API)를 포함한다. 서버 컴포넌트 기반으로 동작하며, 클라이언트 상호작용이 필요한 부분에만 `"use client"`를 선언한다.

**Dependency:** `next` 16, `react` 19, TypeScript 5

---

## Directory Structure

```
app/
├── layout.tsx          # 루트 레이아웃 (폰트, 메타데이터, 글로벌 스타일)
├── page.tsx            # 홈 페이지 (채팅 UI 진입점)
├── globals.css         # Tailwind 글로벌 스타일
└── api/
    └── chat/
        └── route.ts    # Gemini LLM 스트리밍 Route Handler (POST, SSE)
```

---

## Tech Stack & Constraints

- Route Handler는 반드시 `app/api/` 하위에 `route.ts`로 생성한다.
- 스트리밍 응답은 `ReadableStream` + `text/event-stream` Content-Type으로 구현한다.
- Gemini API 호출은 이 디렉토리의 서버 사이드 코드에서만 수행한다.
- 클라이언트 컴포넌트(`"use client"`)는 페이지/레이아웃에 직접 작성하지 않고 `components/`로 분리한 뒤 import한다.

---

## Implementation Patterns

**Route Handler (SSE 스트리밍):**
```typescript
// app/api/chat/route.ts
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const { messages } = await req.json();
  const stream = new ReadableStream({ ... });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
```

**에러 응답 형식:**
```typescript
return Response.json(
  { error: { code: "INVALID_REQUEST", message: "..." } },
  { status: 400 }
);
```

**HTTP 상태 코드 매핑:**
- `400` — 잘못된 요청 (필수 파라미터 누락)
- `401` / `403` — API 키 오류
- `429` — Rate limit 초과
- `500` — 서버 내부 오류

---

## Testing Strategy

- `pnpm typecheck` — 타입 오류 우선 확인
- `pnpm lint` — ESLint 규칙 준수 확인
- Route Handler 테스트: `curl` 또는 `fetch`로 `/api/chat` 직접 호출하여 스트리밍 확인

---

## Local Golden Rules

**Do's:**
- Route Handler 파일 상단에 `export const runtime = "nodejs"` 또는 `"edge"`를 명시한다 (SSE는 `nodejs` 권장).
- 스트리밍 응답에 반드시 `[DONE]` 종료 신호를 포함한다.
- `req.json()` 파싱 시 try/catch로 감싸고 400 에러를 반환한다.
- 환경 변수는 `process.env.GEMINI_API_KEY` 형태로 읽고, 없으면 500 에러를 즉시 반환한다.

**Don'ts:**
- `page.tsx` 또는 `layout.tsx`에 비즈니스 로직을 직접 작성하지 않는다.
- Route Handler에서 클라이언트 전용 API(window, localStorage 등)를 사용하지 않는다.
- `app/api/` 이외 경로에 Route Handler를 생성하지 않는다.
- 스트리밍 중 에러 발생 시 스트림을 무음으로 종료하지 않는다. 에러 이벤트를 명시적으로 전송한다.
