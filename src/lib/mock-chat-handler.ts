import type {
  ChatErrorCode,
  ChatResponseDto,
  SourceCitation,
  SupportedLocale,
  SupportCategory,
} from "@/types/chat";
import type { ChatHandler, ChatTurnInput } from "@/types/chat-ui";

/**
 * UI-only mock of the `POST /api/chat` backend.
 *
 * It simulates realistic latency, localized answers, source citations and the
 * error shapes defined in `src/types/chat.ts` so the whole UI can be exercised
 * without a live database or AI provider.
 *
 * TODO: Wire to POST /api/chat — replace `createMockChatHandler` in
 * `src/app/page.tsx` with `createChatApiHandler()` (or a thin fetch wrapper
 * around `/api/chat`) once the UI is approved. Nothing else in the UI needs to
 * change, because every component depends on the `ChatHandler` interface.
 */

export class MockChatError extends Error {
  readonly code: ChatErrorCode | "NETWORK_ERROR";
  readonly status: number;
  readonly locale: SupportedLocale;

  constructor(
    code: ChatErrorCode | "NETWORK_ERROR",
    message: string,
    status: number,
    locale: SupportedLocale
  ) {
    super(message);
    this.name = "MockChatError";
    this.code = code;
    this.status = status;
    this.locale = locale;
  }
}

interface MockPolicy {
  slug: string;
  category: SupportCategory;
  title: Record<SupportedLocale, string>;
  answer: Record<SupportedLocale, string>;
  keywords: string[];
}

const POLICIES: MockPolicy[] = [
  {
    slug: "shipping-times-and-free-threshold",
    category: "shipping",
    title: {
      el: "Χρόνοι Αποστολής & Δωρεάν Μεταφορικά",
      en: "Shipping Times & Free Shipping Threshold",
    },
    answer: {
      el: "Οι παραγγελίες αποστέλλονται εντός 1–3 εργάσιμων ημερών σε όλη την Ελλάδα.\n\n• Δωρεάν μεταφορικά για παραγγελίες άνω των 50€.\n• Για παραγγελίες κάτω των 50€, το κόστος αποστολής είναι 3,50€.",
      en: "Orders are dispatched within 1–3 business days across Greece.\n\n• Free shipping for orders over €50.\n• For orders under €50, the standard shipping cost is €3.50.",
    },
    keywords: [
      "μεταφορ",
      "αποστολ",
      "δωρεαν",
      "shipping",
      "delivery",
      "free",
      "courier",
    ],
  },
  {
    slug: "returns-14-days-policy",
    category: "returns",
    title: {
      el: "Πολιτική Επιστροφών (14 Ημέρες)",
      en: "14-Day Return Policy",
    },
    answer: {
      el: "Οι επιστροφές γίνονται δεκτές εντός 14 ημερολογιακών ημερών από την παραλαβή. Το προϊόν πρέπει να είναι αφόρετο, με όλες τις ετικέτες και την αρχική του συσκευασία.",
      en: "Returns are accepted within 14 calendar days of delivery. The item must be unworn, with all tags attached and in its original packaging.",
    },
    keywords: ["επιστροφ", "return", "refund", "14"],
  },
  {
    slug: "size-exchange-cost-and-courier",
    category: "returns",
    title: {
      el: "Αλλαγή Μεγέθους & Κόστος Μεταφορικών",
      en: "Size Exchange & Courier Cost",
    },
    answer: {
      el: "Η πρώτη αλλαγή μεγέθους είναι δωρεάν μέσω της συνεργαζόμενης courier. Η δεύτερη αλλαγή για την ίδια παραγγελία έχει χρέωση 3€.",
      en: "The first size exchange is free via our partner courier. A second exchange for the same order carries a €3 fee.",
    },
    keywords: ["μεγεθ", "αλλαγ", "exchange", "size", "courier"],
  },
  {
    slug: "payment-methods-and-installments",
    category: "payments",
    title: {
      el: "Τρόποι Πληρωμής & Άτοκες Δόσεις",
      en: "Payment Methods & Interest-Free Installments",
    },
    answer: {
      el: "Δεχόμαστε κάρτα, αντικαταβολή (χρέωση 2€) και άτοκες δόσεις έως 4 δόσεις για αγορές άνω των 80€.",
      en: "We accept card payments, cash on delivery (€2 fee) and interest-free installments up to 4 installments for purchases over €80.",
    },
    keywords: [
      "πληρωμ",
      "δοσ",
      "δόσ",
      "αντικαταβολ",
      "payment",
      "installment",
      "cash",
      "cod",
    ],
  },
  {
    slug: "defective-product-and-warranty",
    category: "warranty",
    title: {
      el: "Ελαττωματικό Προϊόν & Εγγύηση",
      en: "Defective Item & Warranty",
    },
    answer: {
      el: "Αν παραλάβετε ελαττωματικό ή λάθος προϊόν, επικοινωνήστε μαζί μας εντός 14 ημερών με φωτογραφία. Σε επιβεβαιωμένο ελάττωμα, τα έξοδα επιστροφής και επαναποστολής καλύπτονται από το κατάστημα.",
      en: "If you receive a defective or wrong item, contact us within 14 days with a photo. For a confirmed defect, return and reshipping costs are covered by the store.",
    },
    keywords: ["ελαττωμ", "εγγυησ", "εγγυη", "defect", "warranty", "broken"],
  },
];

const OFF_TOPIC_ANSWER: Record<SupportedLocale, string> = {
  el: "Δεν μπόρεσα να βρω σχετική πληροφορία στην πολιτική του καταστήματος. Μπορώ να βοηθήσω με αποστολές, επιστροφές, πληρωμές και εγγύηση.",
  en: "I couldn't find relevant information in our store policy. I can help with shipping, returns, payments and warranty questions.",
};

/** Deterministic language detection for the mock (the real backend does this). */
export function detectMockLocale(text: string): SupportedLocale {
  return /[\u0370-\u03ff\u1f00-\u1fff]/.test(text) ? "el" : "en";
}

function normalize(text: string): string {
  return text
    .toLocaleLowerCase("el")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

interface PolicyScore {
  hits: number;
  /** Index of the earliest matched keyword; breaks ties in favour of topic focus. */
  firstMatch: number;
}

function scorePolicy(policy: MockPolicy, query: string): PolicyScore {
  const haystack = normalize(query);
  let hits = 0;
  let firstMatch = Number.POSITIVE_INFINITY;
  for (const keyword of policy.keywords) {
    const index = haystack.indexOf(normalize(keyword));
    if (index === -1) continue;
    hits += 1;
    firstMatch = Math.min(firstMatch, index);
  }
  return { hits, firstMatch };
}

function buildSources(
  policy: MockPolicy,
  locale: SupportedLocale
): SourceCitation[] {
  return [
    {
      id: POLICIES.indexOf(policy) + 1,
      slug: policy.slug,
      title: policy.title[locale],
      category: policy.category,
      similarity: 0.84,
    },
  ];
}

export interface MockChatHandlerOptions {
  /** Base latency in ms; jitter is added on top. */
  latencyMs?: number;
  /**
   * Probability (0–1) that a request fails with a simulated error. Keep this
   * low so the demo feels healthy; explicit triggers below always work.
   */
  failureRate?: number;
}

export function createMockChatHandler(
  options: MockChatHandlerOptions = {}
): ChatHandler {
  const { latencyMs = 700, failureRate = 0.05 } = options;

  return {
    async send(input, signal) {
      const locale = input.locale ?? detectMockLocale(input.message);
      await delay(latencyMs + Math.random() * 500, signal);

      const failure = maybeFail(input, locale, failureRate);
      if (failure) {
        throw failure;
      }

      return buildMockResponse(input, locale);
    },
  };
}

function buildMockResponse(
  input: ChatTurnInput,
  locale: SupportedLocale
): ChatResponseDto {
  const query = input.message.trim();
  const candidates = input.category
    ? POLICIES.filter((policy) => policy.category === input.category)
    : POLICIES;

  const ranked = candidates
    .map((policy) => ({ policy, score: scorePolicy(policy, query) }))
    .filter((entry) => entry.score.hits > 0)
    .sort(
      (a, b) =>
        b.score.hits - a.score.hits ||
        a.score.firstMatch - b.score.firstMatch
    );

  const best = ranked[0];
  if (!best) {
    return { answer: OFF_TOPIC_ANSWER[locale], locale, sources: [] };
  }

  return {
    answer: best.policy.answer[locale],
    locale,
    sources: buildSources(best.policy, locale),
  };
}

function maybeFail(
  input: ChatTurnInput,
  locale: SupportedLocale,
  failureRate: number
): MockChatError | null {
  const query = normalize(input.message);

  // Deterministic triggers so every error state is easy to preview.
  if (query.includes("offline") || query.includes("δικτυο")) {
    return new MockChatError(
      "NETWORK_ERROR",
      "Failed to fetch",
      0,
      locale
    );
  }
  if (query.includes("503") || query.includes("error")) {
    return new MockChatError(
      "AI_SERVICE_UNAVAILABLE",
      "The AI service is temporarily unavailable.",
      503,
      locale
    );
  }
  if (Math.random() < failureRate) {
    return new MockChatError(
      "DATABASE_UNAVAILABLE",
      "The support database is temporarily unavailable.",
      503,
      locale
    );
  }
  return null;
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
