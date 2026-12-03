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
│  │  ├─ page.tsx                # chat page: state, header, welcome state
│  │  └─ api/chat/
│  │     ├─ route.ts             # POST /api/chat handler + error boundary
│  │     └─ validation.ts        # body parsing, field validation, error bodies
│  ├─ components/
│  │  ├─ ChatWindow.tsx          # thread, bubbles, typing indicator, error + retry
│  │  ├─ ChatInput.tsx           # auto-expanding composer, limits, sending
│  │  └─ SourceBadges.tsx        # policy citations (category + similarity)
│  ├─ lib/
│  │  ├─ chat-api-handler.ts     # fetch client for POST /api/chat
│  │  ├─ mock-chat-handler.ts    # offline mock adapter (UI-only mode)
│  │  ├─ chat-copy.ts            # el/en UI copy, categories, starter prompts
│  │  └─ chat-utils.ts           # validation, code-point counting, formatting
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
`ChatHandler` interface, and `createChatApiHandler()` is the one place that
performs the HTTP call.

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

| File | Responsibility |
| ---- | -------------- |
| `src/app/page.tsx` | Owns conversation state: messages, pending flag, locale and category selection, retry/stop/new-chat actions. Renders the header, welcome state and composer. |
| `src/components/ChatWindow.tsx` | Scrollable thread with distinct user/assistant bubbles, timestamps, smooth auto-scroll, typing indicator and inline error banners with Retry. |
| `src/components/ChatInput.tsx` | Auto-expanding textarea: `Enter` sends, `Shift+Enter` adds a line, live character counter, code-point limit, disabled state while loading, Stop button. |
| `src/components/SourceBadges.tsx` | Renders cited documents with a category badge, title and similarity percentage; renders nothing for an empty `sources` array. |
| `src/lib/chat-api-handler.ts` | `createChatApiHandler()` — the `fetch` client for `POST /api/chat`. Sends only validated fields, sets `Accept-Language`, supports `AbortSignal`, and maps failures to a typed `ChatApiError`. |
| `src/lib/mock-chat-handler.ts` | `createMockChatHandler()` — an offline adapter with simulated latency, answers, sources and error states for UI work without a backend. |
| `src/lib/chat-copy.ts` | All Greek/English UI strings: labels, placeholders, category names, starter prompts, error titles and messages. |
| `src/types/chat.ts` | Shared API contract: `ChatRequestDto`, `ChatResponseDto`, `SourceCitation`, `SupportedLocale`, `SupportCategory`, `ChatErrorCode`. |
| `src/types/chat-ui.ts` | UI-only types plus the `ChatHandler` interface every backend adapter implements. |

### Swapping the backend adapter

Both adapters implement the same interface, so the UI is unchanged either way:

```ts
// src/types/chat-ui.ts
export interface ChatHandler {
  send(input: ChatTurnInput, signal?: AbortSignal): Promise<ChatResponseDto>;
}
```

In `src/app/page.tsx`:

```ts
const chatHandler = createChatApiHandler();  // live: POST /api/chat
// const chatHandler = createMockChatHandler();  // offline UI-only mode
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