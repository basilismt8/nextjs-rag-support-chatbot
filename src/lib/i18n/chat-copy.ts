import type { SupportedLocale, SupportCategory } from "@/types/chat";

export interface SuggestedPrompt {
  id: string;
  category: SupportCategory;
  label: string;
  prompt: string;
}

export interface ChatCopy {
  headerTitle: string;
  headerSubtitle: string;
  statusOnline: string;
  newChat: string;
  languageLabel: string;
  languageAuto: string;
  categoryLabel: string;
  categoryAll: string;
  categoryNames: Record<SupportCategory, string>;
  welcomeTitle: string;
  welcomeBody: string;
  suggestedTitle: string;
  suggestedPrompts: SuggestedPrompt[];
  inputPlaceholder: string;
  send: string;
  stop: string;
  characterCount: (count: number, max: number) => string;
  characterLimitReached: (max: number) => string;
  typing: string;
  sourcesTitle: string;
  similarityLabel: string;
  retry: string;
  failedToSend: string;
  errorTitles: Record<string, string>;
  /** Localized explanation for a failed request, keyed by error code. */
  errorMessages: Record<string, string>;
  disclaimer: string;
  userLabel: string;
  assistantLabel: string;
  clearLabel: string;
}

const CATEGORY_NAMES: Record<SupportedLocale, Record<SupportCategory, string>> =
  {
    el: {
      shipping: "Αποστολές",
      returns: "Επιστροφές",
      payments: "Πληρωμές",
      warranty: "Εγγύηση",
    },
    en: {
      shipping: "Shipping",
      returns: "Returns",
      payments: "Payments",
      warranty: "Warranty",
    },
  };

const COPY: Record<SupportedLocale, ChatCopy> = {
  el: {
    headerTitle: "Smart E-Shop Υποστήριξη",
    headerSubtitle: "Απαντήσεις για αποστολές, επιστροφές, πληρωμές & εγγύηση",
    statusOnline: "Σε σύνδεση",
    newChat: "Νέα συνομιλία",
    languageLabel: "Γλώσσα",
    languageAuto: "Αυτόματο",
    categoryLabel: "Κατηγορία",
    categoryAll: "Όλες",
    categoryNames: CATEGORY_NAMES.el,
    welcomeTitle: "Πώς μπορούμε να βοηθήσουμε;",
    welcomeBody:
      "Ρωτήστε μας για την πολιτική του καταστήματος. Επιλέξτε μία από τις συχνές ερωτήσεις για γρήγορη απάντηση.",
    suggestedTitle: "Δημοφιλείς ερωτήσεις",
    suggestedPrompts: [
      {
        id: "shipping",
        category: "shipping",
        label: "Μεταφορικά & δωρεάν όριο",
        prompt:
          "Πόσο κοστίζουν τα μεταφορικά και από ποιο ποσό παραγγελίας είναι δωρεάν;",
      },
      {
        id: "returns",
        category: "returns",
        label: "Επιστροφές 14 ημερών",
        prompt: "Ποια είναι η πολιτική επιστροφών των 14 ημερών;",
      },
      {
        id: "exchange",
        category: "returns",
        label: "Κόστος αλλαγής μεγέθους",
        prompt: "Πόσο κοστίζει η αλλαγή μεγέθους;",
      },
      {
        id: "installments",
        category: "payments",
        label: "Άτοκες δόσεις",
        prompt: "Προσφέρετε άτοκες δόσεις και με ποιους όρους;",
      },
      {
        id: "cod",
        category: "payments",
        label: "Αντικαταβολή",
        prompt: "Μπορώ να πληρώσω με αντικαταβολή και πόσο κοστίζει;",
      },
      {
        id: "warranty",
        category: "warranty",
        label: "Ελαττωματικό προϊόν",
        prompt:
          "Τι κάνω αν παραλάβω ελαττωματικό προϊόν και τι καλύπτει η εγγύηση;",
      },
    ],
    inputPlaceholder: "Γράψτε την ερώτησή σας… (Enter για αποστολή)",
    send: "Αποστολή",
    stop: "Διακοπή",
    characterCount: (count, max) => `${count}/${max} χαρακτήρες`,
    characterLimitReached: (max) =>
      `Έχετε φτάσει το όριο των ${max} χαρακτήρων.`,
    typing: "Το κατάστημα πληκτρολογεί…",
    sourcesTitle: "Πηγές πολιτικής",
    similarityLabel: "συνάφεια",
    retry: "Δοκιμάστε ξανά",
    failedToSend: "Η αποστολή απέτυχε.",
    errorTitles: {
      NETWORK_ERROR: "Πρόβλημα σύνδεσης",
      AI_SERVICE_UNAVAILABLE: "Η υπηρεσία είναι προσωρινά μη διαθέσιμη",
      DATABASE_UNAVAILABLE: "Η υπηρεσία είναι προσωρινά μη διαθέσιμη",
      CONFIGURATION_ERROR: "Η υπηρεσία δεν είναι ρυθμισμένη",
      INVALID_MESSAGE: "Μη έγκυρο μήνυμα",
      MESSAGE_TOO_LONG: "Το μήνυμα είναι πολύ μεγάλο",
      INVALID_BODY: "Μη έγκυρο αίτημα",
      INVALID_JSON: "Μη έγκυρο αίτημα",
      INVALID_CATEGORY: "Μη έγκυρη κατηγορία",
      INVALID_LOCALE: "Μη έγκυρη γλώσσα",
      INVALID_LIMIT: "Μη έγκυρη παράμετρος",
      AI_SERVICE_UNAUTHORIZED: "Η υπηρεσία AI δεν είναι διαθέσιμη",
      INTERNAL_ERROR: "Κάτι πήγε στραβά",
    },
    errorMessages: {
      NETWORK_ERROR:
        "Δεν ήταν δυνατή η σύνδεση με την υπηρεσία υποστήριξης. Ελέγξτε τη σύνδεσή σας και δοκιμάστε ξανά.",
      AI_SERVICE_UNAVAILABLE:
        "Η υπηρεσία AI είναι προσωρινά μη διαθέσιμη. Δοκιμάστε ξανά σε λίγο.",
      AI_SERVICE_UNAUTHORIZED:
        "Η υπηρεσία AI δεν είναι διαθέσιμη αυτή τη στιγμή.",
      DATABASE_UNAVAILABLE:
        "Η βάση δεδομένων υποστήριξης είναι προσωρινά μη διαθέσιμη.",
      CONFIGURATION_ERROR:
        "Η υπηρεσία υποστήριξης δεν έχει ρυθμιστεί σωστά.",
      INVALID_MESSAGE: "Το μήνυμα δεν μπορεί να είναι κενό.",
      MESSAGE_TOO_LONG:
        "Το μήνυμα υπερβαίνει το όριο των 1.000 χαρακτήρων.",
      INVALID_BODY: "Το αίτημα δεν ήταν έγκυρο. Δοκιμάστε ξανά.",
      INVALID_JSON: "Το αίτημα δεν ήταν έγκυρο. Δοκιμάστε ξανά.",
      INVALID_CATEGORY: "Η επιλεγμένη κατηγορία δεν είναι έγκυρη.",
      INVALID_LOCALE: "Η επιλεγμένη γλώσσα δεν είναι έγκυρη.",
      INVALID_LIMIT: "Το αίτημα περιέχει μη έγκυρη παράμετρο.",
      INTERNAL_ERROR:
        "Κάτι πήγε στραβά κατά την επεξεργασία του αιτήματος. Δοκιμάστε ξανά.",
    },
    disclaimer:
      "Οι απαντήσεις βασίζονται στην πολιτική του καταστήματος και ενδέχεται να μην καλύπτουν κάθε περίπτωση.",
    userLabel: "Εσείς",
    assistantLabel: "Υποστήριξη",
    clearLabel: "Καθαρισμός συνομιλίας",
  },
  en: {
    headerTitle: "Smart E-Shop Support",
    headerSubtitle: "Answers about shipping, returns, payments & warranty",
    statusOnline: "Online",
    newChat: "New chat",
    languageLabel: "Language",
    languageAuto: "Auto",
    categoryLabel: "Category",
    categoryAll: "All",
    categoryNames: CATEGORY_NAMES.en,
    welcomeTitle: "How can we help?",
    welcomeBody:
      "Ask about our store policies. Pick a common question below for a quick answer.",
    suggestedTitle: "Popular questions",
    suggestedPrompts: [
      {
        id: "shipping",
        category: "shipping",
        label: "Shipping costs & free threshold",
        prompt:
          "How much is shipping, and from what order total is it free?",
      },
      {
        id: "returns",
        category: "returns",
        label: "14-day returns",
        prompt: "What is your 14-day return policy?",
      },
      {
        id: "exchange",
        category: "returns",
        label: "Size exchange fee",
        prompt: "How much does a size exchange cost?",
      },
      {
        id: "installments",
        category: "payments",
        label: "Interest-free installments",
        prompt: "Do you offer interest-free installments, and on what terms?",
      },
      {
        id: "cod",
        category: "payments",
        label: "Cash on delivery",
        prompt: "Can I pay cash on delivery, and what does it cost?",
      },
      {
        id: "warranty",
        category: "warranty",
        label: "Defective item warranty",
        prompt:
          "What should I do if I receive a defective item, and what does the warranty cover?",
      },
    ],
    inputPlaceholder: "Type your question… (Enter to send)",
    send: "Send",
    stop: "Stop",
    characterCount: (count, max) => `${count}/${max} characters`,
    characterLimitReached: (max) => `You've reached the ${max}-character limit.`,
    typing: "Support is typing…",
    sourcesTitle: "Policy sources",
    similarityLabel: "match",
    retry: "Retry",
    failedToSend: "Sending failed.",
    errorTitles: {
      NETWORK_ERROR: "Connection problem",
      AI_SERVICE_UNAVAILABLE: "Service temporarily unavailable",
      DATABASE_UNAVAILABLE: "Service temporarily unavailable",
      CONFIGURATION_ERROR: "Service is not configured",
      INVALID_MESSAGE: "Invalid message",
      MESSAGE_TOO_LONG: "Message is too long",
      INVALID_BODY: "Invalid request",
      INVALID_JSON: "Invalid request",
      INVALID_CATEGORY: "Invalid category",
      INVALID_LOCALE: "Invalid language",
      INVALID_LIMIT: "Invalid parameter",
      AI_SERVICE_UNAUTHORIZED: "AI service unavailable",
      INTERNAL_ERROR: "Something went wrong",
    },
    errorMessages: {
      NETWORK_ERROR:
        "Could not reach the support service. Check your connection and try again.",
      AI_SERVICE_UNAVAILABLE:
        "The AI service is temporarily unavailable. Please try again shortly.",
      AI_SERVICE_UNAUTHORIZED: "The AI service is unavailable at the moment.",
      DATABASE_UNAVAILABLE:
        "The support database is temporarily unavailable.",
      CONFIGURATION_ERROR: "The support service is not configured correctly.",
      INVALID_MESSAGE: "The message cannot be empty.",
      MESSAGE_TOO_LONG: "The message exceeds the 1,000-character limit.",
      INVALID_BODY: "The request was invalid. Please try again.",
      INVALID_JSON: "The request was invalid. Please try again.",
      INVALID_CATEGORY: "The selected category is not valid.",
      INVALID_LOCALE: "The selected language is not valid.",
      INVALID_LIMIT: "The request contained an invalid parameter.",
      INTERNAL_ERROR:
        "Something went wrong while handling your request. Please try again.",
    },
    disclaimer:
      "Answers are based on our store policy and may not cover every case.",
    userLabel: "You",
    assistantLabel: "Support",
    clearLabel: "Clear conversation",
  },
};

export function getChatCopy(locale: SupportedLocale): ChatCopy {
  return COPY[locale];
}

/** Localized category names without pulling in the whole dictionary. */
export function getCategoryNames(
  locale: SupportedLocale
): Record<SupportCategory, string> {
  return CATEGORY_NAMES[locale];
}
