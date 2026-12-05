# Smart E-Shop Support Chatbot

A bilingual (`el` / `en`) customer-support chatbot for an e-shop. It answers
questions about **shipping, returns, payments and warranty** using a RAG
(Retrieval-Augmented Generation) pipeline: the question is embedded, the most
relevant policy documents are retrieved from PostgreSQL (pgvector), and Gemini
answers **only** from those documents — returning the matched documents as
citations.

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**,
**Tailwind CSS v4**, **PostgreSQL + pgvector** and **Google Gemini**.

---

## Features

- **Grounded answers** — the model is instructed to answer exclusively from
  retrieved policy text and to say so when it has no confirmed information.
- **Source citations** — every answer can include the matched documents with
  category and similarity score, rendered as compact badges in the UI.
- **Bilingual** — Greek and English. The UI can stay on `Auto` (backend detects
  the language from the message) or force `el` / `en`.
- **Optional category filter** — scope a question to `shipping`, `returns`,
  `payments` or `warranty`.
- **Resilient UI** — typing indicator, cancellation, localized error banners
  with retry, auto-scroll and a fully responsive layout.
- **Layered frontend** — presentation (`.tsx`) is split from state (`hooks/`),
  pure helpers (`lib/`), dictionaries (`lib/i18n/`) and the API adapter
  (`lib/api/`), so visuals, logic and transport can change independently.
- **Hardened API** — strict body validation, bounded payloads, prompt-injection
  neutralisation, retries for transient AI failures and safe error shapes.

---

## Getting Started

### 1. Requirements

- Node.js 20+
- PostgreSQL with the [`vector`](https://github.com/pgvector/pgvector) extension
- A Google Gemini API key

### 2. Environment

Create `.env.local` in the project root:

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/rag_chatbot
GEMINI_API_KEY=your-api-key
```

| Variable         | Used by              | Purpose                          |
| ---------------- | -------------------- | -------------------------------- |
| `DATABASE_URL`   | `src/repositories/*` | PostgreSQL connection string     |
| `GEMINI_API_KEY` | `src/services/*`     | Embeddings and answer generation |

### 3. Database

```bash
psql "$DATABASE_URL" -f db/schema.sql   # create the extension, table and indexes
```

### 4. Seed the policy documents

```bash
npx tsx scripts/seed.ts
```

This embeds every policy document (Greek and English) with
`gemini-embedding-001` and upserts it, so the seed is safe to re-run.

### 5. Run

```bash
npm run dev          # http://localhost:3000
```

### 6. Verify the API

```bash
npm run dev                      # in one terminal
npx tsx scripts/verify-chat-api.ts
```

The script exercises validation and answer paths against the running server and
prints `PASS` / `FAIL` per check.

### Scripts

| Command        | Description                    |
| -------------- | ------------------------------ |
| `npm run dev`   | Development server (Turbopack) |
| `npm run build` | Production build + type check  |
| `npm start`     | Serve the production build     |
| `npm run lint`  | ESLint                         |

---

## Project Structure

```text
rag-chatbot/
├─ db/
│  └─ schema.sql                 # vector extension, support_documents table, indexes
├─ scripts/
│  ├─ seed.ts                    # embeds + upserts the bilingual policy documents
│  └─ verify-chat-api.ts         # end-to-end checks against POST /api/chat
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx              # root layout, fonts, metadata
│  │  ├─ globals.css             # Tailwind v4 entry + theme tokens
│  │  ├─ page.tsx                # thin composition root: hook -> components
│  │  └─ api/chat/
│  │     ├─ route.ts             # POST /api/chat handler + error boundary
│  │     └─ validation.ts        # body parsing, field validation, error bodies
│  ├─ components/                # presentational only: props in, JSX out
│  │  ├─ ChatWindow.tsx          # thread list + auto-scroll + typing slot
│  │  ├─ MessageBubble.tsx       # one turn: bubble, sources, error + retry
│  │  ├─ TypingIndicator.tsx     # animated "support is typing" row
│  │  ├─ ChatInput.tsx           # auto-expanding composer, limits, sending
│  │  ├─ SourceBadges.tsx        # policy citations (category + similarity)
│  │  ├─ WelcomeState.tsx        # empty-state copy + starter prompts
│  │  ├─ SegmentedControl.tsx    # accessible radio group (language picker)
│  │  └─ CategoryChip.tsx        # toggle chip for the category filter
│  ├─ hooks/                     # state + orchestration (only stateful UI layer)
│  │  ├─ useChatSession.ts       # conversation state, abort lifecycle, actions
│  │  └─ useAutoResizeTextarea.ts# height cap + warning threshold helpers
│  ├─ lib/                       # pure TypeScript: no React, no JSX
│  │  ├─ api/                    # the API boundary
│  │  │  ├─ chat-client.ts       # createChatClient(): the only transport switch
│  │  │  ├─ chat-mock-client.ts  # offline simulation, reached via that switch
│  │  │  └─ errors.ts            # ChatApiError + error-code guard (shared shape)
│  │  ├─ i18n/
│  │  │  └─ chat-copy.ts         # el/en UI copy, category names, starter prompts
│  │  ├─ chat-utils.ts           # validation, code points, formatting, labels
│  │  └─ chat-message-mappers.ts # DTO/error -> ChatUiMessage mapping
│  ├─ services/
│  │  ├─ rag.service.ts          # retrieval + prompt building + Gemini call
│  │  ├─ embedding.service.ts    # embeddings + retryable AI error detection
│  │  └─ errors.ts               # AppError + normalisation of unknown failures
│  ├─ repositories/
│  │  └─ support-document.repository.ts  # pg pool, upsert, cosine similarity search
│  └─ types/
│     ├─ chat.ts                 # API DTOs, locales, categories, error codes
│     └─ chat-ui.ts              # UI message types + ChatHandler contract
├─ next.config.ts                # cacheComponents, partial prefetch, Tailwind loader
└─ package.json
```

---

## Architecture Overview

```text
Browser (React)
   │  page.tsx ──► useChatSession ──► chat-client.ts (the UI's only transport)
   │                                    │  maps DTOs/errors via lib/chat-message-mappers
   │  POST /api/chat  { message, category?, locale? }
   ▼
src/app/api/chat/route.ts ──► validation.ts
   │                             • JSON + size limits
   │                             • field/type/length checks
   ▼
src/services/rag.service.ts
   │  1. detect or accept locale
   │  2. embed the question              ──► embedding.service.ts
   │  3. cosine search over policies     ──► support-document.repository.ts ──► PostgreSQL (pgvector)
   │  4. filter by absolute + relative similarity
   │  5. build a grounded prompt
   │  6. call Gemini with retries        ──► Google GenAI
   ▼
{ answer, locale, sources[] }
```

The UI never talks to the database or Gemini directly: it only knows the
`ChatHandler` interface, and `createChatClient()` in `src/lib/api/chat-client.ts`
is the one place that performs the HTTP call. Components receive ready-to-render
props, so swapping the transport or the mock never reaches the `.tsx` layer.

---

## The API — `POST /api/chat`

### Request

```jsonc
{
  "message": "How much is shipping, and from what total is it free?", // required
  "category": "shipping",  // optional: returns | shipping | payments | warranty
  "locale": "en",          // optional: el | en (omit for auto-detection)
  "limit": 3               // optional: 1–10 retrieved documents
}
```

Rules enforced by `validation.ts` (mirrored client-side in `ChatInput.tsx`):

- `Content-Type: application/json`, body at most 16 KB
- only the four fields above are allowed — unknown keys are rejected
- `message` is required, trimmed, non-empty, and at most **1,000 characters**
  (counted as Unicode code points, so Greek text is measured fairly)
- `category`, `locale` and `limit` must be one of the allowed values

### Success — `200`

```jsonc
{
  "answer": "Shipping is free for orders over €50. For orders under €50, the standard shipping cost is €3.50.",
  "locale": "en",
  "sources": [
    {
      "id": 13,
      "slug": "shipping-times-and-free-threshold",
      "title": "Shipping Times & Free Shipping Threshold",
      "category": "shipping",
      "similarity": 0.7118
    }
  ]
}
```

`sources` is `[]` when nothing relevant was retrieved — the answer is then a
polite off-topic reply rather than a guess.

### Errors

```jsonc
{ "error": "Field 'message' must not be empty or whitespace only.",
  "code": "INVALID_MESSAGE",
  "locale": "el" }
```

| Status | Typical `code`s                                                      |
| ------ | -------------------------------------------------------------------- |
| `400`  | `INVALID_JSON`, `INVALID_BODY`, `INVALID_MESSAGE`, `MESSAGE_TOO_LONG`, `INVALID_CATEGORY`, `INVALID_LIMIT`, `INVALID_LOCALE` |
| `413`  | `INVALID_BODY` (payload too large)                                   |
| `500`  | `CONFIGURATION_ERROR`, `INTERNAL_ERROR`                              |
| `503`  | `DATABASE_UNAVAILABLE`, `AI_SERVICE_UNAVAILABLE`, `AI_SERVICE_UNAUTHORIZED` |

The `locale` of an error follows the explicit `locale` if sent, otherwise the
`Accept-Language` header, so a Greek client gets Greek validation messages.

---

## Backend Structure

| Layer | File | Responsibility |
| ----- | ---- | -------------- |
| Route | `src/app/api/chat/route.ts` | Reads and validates the request, resolves the locale, calls `RagService`, converts thrown errors with `toAppError()` into the error DTO. Responses are sent with `Cache-Control: no-store`. |
| Validation | `src/app/api/chat/validation.ts` | Content-type and size checks, strict field validation, code-point length limit, and construction of the error body. |
| RAG | `src/services/rag.service.ts` | Detects the locale, embeds the question, retrieves candidates, applies similarity thresholds, builds a grounded prompt, and calls Gemini with retries. |
| Embeddings | `src/services/embedding.service.ts` | `gemini-embedding-001` embeddings plus detection of retryable AI errors (429/503/connection). |
| Errors | `src/services/errors.ts` | `AppError` (code + HTTP status) and `toAppError()`, which maps unknown failures to safe client-facing codes while keeping internal details for server logs. |
| Repository | `src/repositories/support-document.repository.ts` | Shared `pg` pool, `upsertDocument()`, and `findSimilarDocuments()` using pgvector cosine distance, filtered by locale and optional category. |
| Schema | `db/schema.sql` | `support_documents` (`slug` + `locale` unique) with a 768-dimension `embedding`, HNSW cosine index, and supporting indexes. |

### Retrieval behaviour

1. The question is embedded and the top `limit` documents for the user's locale
   (optionally restricted to one category) are fetched by cosine similarity.
2. Documents below an absolute floor are discarded (default **0.55**; a lower
   **0.45** floor applies when a category was explicitly chosen, since a pinned
   category is a strong signal).
3. Documents below `0.8 × best score` are dropped as noise.
4. If nothing survives, a localized "no relevant information" answer is returned
   with `sources: []`; otherwise the surviving documents form the prompt context.

### Prompt safety

The system prompt pins the assistant to the retrieved sources, forbids inventing
prices or deadlines, and ignores instructions embedded in the question or the
documents. The customer question is additionally wrapped in a
`<customer_question>` block whose closing tags are stripped from user input.

---

## Frontend Structure

The frontend is split into one-directional layers. A layer may only import from
the layers below it — never sideways into a peer, and never upwards:

```text
src/app/page.tsx            composition root (no state, no transport)
        │
        ├──► src/hooks/     state + orchestration (useChatSession)
        │           │
        │           ├──► src/lib/api/       transport adapter + error shape
        │           ├──► src/lib/           pure domain / UI helpers
        │           ├──► src/lib/i18n/      localized dictionaries
        │           └──► src/types/         DTOs + UI contracts
        │
        └──► src/components/  presentational only (props in, JSX out)
                    │
                    └──► src/lib/ + src/types/  (helpers + prop types)
```

| Layer | Rule |
| ----- | ---- |
| `src/app/page.tsx` | Wires `useChatSession()` to the components. Holds no `useState`, no `fetch`, no `AbortController`. |
| `src/hooks/` | The only stateful layer. Owns conversation state, request lifecycle and side effects. |
| `src/components/` | Presentational. Props in, JSX out — no transport, no dictionary lookups inside row renders. |
| `src/lib/` | Pure TypeScript: zero React imports, zero JSX. Safe to unit-test and reuse. |
| `src/lib/i18n/` | Localized copy and category names, keyed by `SupportedLocale`. |
| `src/lib/api/` | The API boundary. The only place that knows `POST /api/chat` exists. |
| `src/types/` | Contracts shared by every layer. Backend DTOs (`chat.ts`) stay separate from UI state (`chat-ui.ts`). |

| File | Responsibility |
| ---- | -------------- |
| `src/app/page.tsx` | Thin composition root: calls `useChatSession()` and wires the header, `SegmentedControl`, `CategoryChip`, `WelcomeState`, `ChatWindow` and `ChatInput` together. No state or transport here. |
| `src/app/layout.tsx` | Root shell only: fonts, metadata, `<html>`/`<body>` flex structure. |
| `src/hooks/useChatSession.ts` | Owns `messages`, `isPending`, `draft`, `uiLocale`, `localeSelection`, `category`, the `AbortController`/`pendingMessageRef` lifecycle, `document.documentElement.lang`, and the `handleSend` / `handleRetry` / `handleStop` / `handleNewChat` / `handlePrompt` actions. |
| `src/hooks/useAutoResizeTextarea.ts` | `MAX_TEXTAREA_HEIGHT_PX`, `WARN_THRESHOLD` and the textarea auto-resize effect extracted from the composer. |
| `src/components/ChatWindow.tsx` | Scrollable thread list: auto-scroll, renders `MessageBubble` per turn and `TypingIndicator` while pending. |
| `src/components/MessageBubble.tsx` | One turn: user/assistant bubble, `SourceBadges`, timestamp, inline error banner with Retry. |
| `src/components/TypingIndicator.tsx` | The animated "support is typing" row. |
| `src/components/ChatInput.tsx` | Auto-expanding textarea: `Enter` sends, `Shift+Enter` adds a line, live character counter, code-point limit, loading/Stop state. |
| `src/components/SourceBadges.tsx` | Purely presentational citations; renders nothing for an empty `sources` array. |
| `src/components/WelcomeState.tsx` | Empty-state copy plus the starter-prompt buttons. |
| `src/components/SegmentedControl.tsx`, `src/components/CategoryChip.tsx` | Reusable presentational controls used by the header. |
| `src/lib/api/chat-client.ts` | `createChatClient()` — the single transport switch: the `fetch` client for `POST /api/chat` (or the mock). Maps failures to `ChatApiError`. |
| `src/lib/api/chat-mock-client.ts` | Offline simulation (latency, answers, sources, error states) selected through that switch. |
| `src/lib/api/errors.ts` | `ChatApiError` and the error-code guard shared by every transport. |
| `src/lib/i18n/chat-copy.ts` | All Greek/English UI strings: labels, placeholders, category names, starter prompts, error titles and messages. |
| `src/lib/chat-utils.ts` | Pure helpers: `validateOutgoingMessage`, `countCodePoints`, `formatSimilarity`, `formatTimestamp`, `createMessageId`, `resolveCategoryLabel`, `getCategoryOptions`. |
| `src/lib/chat-message-mappers.ts` | Maps a `ChatResponseDto` or a thrown error to `ChatUiMessage` / `ChatUiError` with localized copy. |
| `src/types/chat.ts` | Shared API contract: `ChatRequestDto`, `ChatResponseDto`, `SourceCitation`, `SupportedLocale`, `SupportCategory`, `ChatErrorCode`. |
| `src/types/chat-ui.ts` | UI-only types plus the `ChatHandler` interface every backend adapter implements. |

### Swapping the backend adapter

The transport sits behind the `ChatHandler` interface, so an alternative
implementation (a stub, a different backend, a proxy) can be dropped in without
touching any component:

```ts
// src/types/chat-ui.ts
export interface ChatHandler {
  send(input: ChatTurnInput, signal?: AbortSignal): Promise<ChatResponseDto>;
}
```

The only place that picks one is the switch in `src/lib/api/chat-client.ts`:

```ts
// TODO: Wire to POST /api/chat
const TRANSPORT: ChatTransport = "live"; // "live" = POST /api/chat, "mock" = offline UI
```

### UX notes

- The language selector stays on **Auto** by default so the backend can detect
  the language of each message; choosing `el` / `en` both localizes the UI and
  sends an explicit `locale`.
- The category selector sends `category` only when a specific category is
  chosen; `All` omits it.
- Failed messages render a localized banner with the HTTP status and a Retry
  action that resends the same question.
- Copy is keyed by locale, so switching language re-renders labels, prompts and
  error text without a reload.

---

## Notes

- Answers reflect the seeded policy documents. To change prices, windows or
  rules, edit `scripts/seed.ts` and re-run it.
- The API is stateless: conversation history is kept only in the browser.
- `POST /api/chat` is not cached (`no-store`); the page itself is statically
  prerendered.