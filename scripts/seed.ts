import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import type { DocumentLocale } from "@/repositories/support-document.repository";

// 1. Φόρτωση περιβάλλοντος πριν φορτωθούν modules που διαβάζουν process.env
const isProduction = process.env.NODE_ENV === "production";

if (!isProduction) {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath)) {
    dotenv.config({ path: envLocalPath });
  }
}

dotenv.config();

interface SeedPolicyItem {
  slug: string;
  locale: DocumentLocale;
  title: string;
  category: string;
  content: string;
  metadata?: Record<string, unknown>;
}

const SEED_DOCUMENTS: SeedPolicyItem[] = [
  // ================= GREEK (el) =================
  {
    slug: "returns-14-days-policy",
    locale: "el",
    title: "Πολιτική Επιστροφών (14 Ημέρες)",
    category: "returns",
    content:
      "Οι επιστροφές προϊόντων γίνονται δεκτές εντός 14 ημερολογιακών ημερών από την ημερομηνία παραλαβής. Το προϊόν πρέπει να βρίσκεται στην αρχική του κατάσταση, αφόρετο/αχρησιμοποίητο, με όλες τις ετικέτες και την αρχική συσκευασία του.",
    metadata: { returnWindowDays: 14 },
  },
  {
    slug: "size-exchange-cost-and-courier",
    locale: "el",
    title: "Αλλαγή Μεγέθους & Κόστος Μεταφορικών",
    category: "returns",
    content:
      "Η πρώτη αλλαγή μεγέθους είναι δωρεάν μέσω της συνεργαζόμενης εταιρείας courier. Σε περίπτωση δεύτερης αλλαγής για την ίδια παραγγελία υπάρχει χρέωση 3€. Η διαθεσιμότητα του νέου μεγέθους ελέγχεται κατά την καταχώριση του αιτήματος.",
    metadata: { firstExchangeFree: true, secondExchangeFeeEur: 3 },
  },
  {
    slug: "shipping-times-and-free-threshold",
    locale: "el",
    title: "Χρόνοι Αποστολής & Δωρεάν Μεταφορικά",
    category: "shipping",
    content:
      "Οι παραγγελίες αποστέλλονται εντός 1–3 εργάσιμων ημερών σε όλη την Ελλάδα. Τα μεταφορικά είναι δωρεάν για παραγγελίες άνω των 50€. Για παραγγελίες κάτω των 50€, το κόστος αποστολής είναι 3,50€.",
    metadata: { freeShippingThresholdEur: 50, standardShippingEur: 3.5 },
  },
  {
    slug: "payment-methods-and-installments",
    locale: "el",
    title: "Τρόποι Πληρωμής & Άτοκες Δόσεις",
    category: "payments",
    content:
      "Δεχόμαστε πληρωμή με χρεωστική/πιστωτική κάρτα, αντικαταβολή κατά την παράδοση (με χρέωση αντικαταβολής 2€) και άτοκες δόσεις έως 4 δόσεις μέσω πιστωτικής κάρτας για αγορές άνω των 80€.",
    metadata: {
      cashOnDeliveryFeeEur: 2,
      maxInstallments: 4,
      minInstallmentsAmountEur: 80,
    },
  },
  {
    slug: "defective-product-and-warranty",
    locale: "el",
    title: "Ελαττωματικό Προϊόν & Εγγύηση",
    category: "warranty",
    content:
      "Αν παραλάβετε ελαττωματικό ή λάθος προϊόν, επικοινωνήστε μαζί μας εντός 14 ημερών επισυνάπτοντας φωτογραφία. Σε επιβεβαιωμένο ελάττωμα ή λάθος αποστολή, τα έξοδα επιστροφής και επαναποστολής καλύπτονται εξ ολοκλήρου από το κατάστημα.",
    metadata: { storeCoversReturnOnDefect: true },
  },

  // ================= ENGLISH (en) =================
  {
    slug: "returns-14-days-policy",
    locale: "en",
    title: "14-Day Return Policy",
    category: "returns",
    content:
      "Product returns are accepted within 14 calendar days from the date of delivery. The item must be in its original condition, unworn/unused, with all tags attached and in its original packaging.",
    metadata: { returnWindowDays: 14 },
  },
  {
    slug: "size-exchange-cost-and-courier",
    locale: "en",
    title: "Size Exchange & Courier Cost",
    category: "returns",
    content:
      "The first size exchange is free via our partner courier service. A second exchange for the same order carries a €3 fee. Availability of the new size is checked when submitting the exchange request.",
    metadata: { firstExchangeFree: true, secondExchangeFeeEur: 3 },
  },
  {
    slug: "shipping-times-and-free-threshold",
    locale: "en",
    title: "Shipping Times & Free Shipping Threshold",
    category: "shipping",
    content:
      "Orders are dispatched within 1–3 business days across Greece. Shipping is free for orders over €50. For orders under €50, the standard shipping cost is €3.50.",
    metadata: { freeShippingThresholdEur: 50, standardShippingEur: 3.5 },
  },
  {
    slug: "payment-methods-and-installments",
    locale: "en",
    title: "Payment Methods & Interest-Free Installments",
    category: "payments",
    content:
      "We accept debit/credit card payments, cash on delivery (with a €2 cash-on-delivery fee), and interest-free installments up to 4 installments via credit card for purchases over €80.",
    metadata: {
      cashOnDeliveryFeeEur: 2,
      maxInstallments: 4,
      minInstallmentsAmountEur: 80,
    },
  },
  {
    slug: "defective-product-and-warranty",
    locale: "en",
    title: "Defective Item & Warranty",
    category: "warranty",
    content:
      "If you receive a defective or wrong item, contact us within 14 days and attach a photo. For a confirmed defect or shipping error, return and reshipment costs are fully covered by the store.",
    metadata: { storeCoversReturnOnDefect: true },
  },
];

async function runSeed() {
  // 2. Φόρτωση services & repository αφού έχει γεμίσει το process.env
  const [
    { EmbeddingService },
    { SupportDocumentRepository, closeDbPool },
  ] = await Promise.all([
    import("@/services/embedding.service"),
    import("@/repositories/support-document.repository"),
  ]);

  const embeddingService = new EmbeddingService();
  const repository = new SupportDocumentRepository();

  try {
    console.log(`Starting ingestion for ${SEED_DOCUMENTS.length} documents...`);

    for (const item of SEED_DOCUMENTS) {
      const embeddingPrompt =
        item.locale === "el"
          ? `${item.title}\nΚατηγορία: ${item.category}\n${item.content}`
          : `${item.title}\nCategory: ${item.category}\n${item.content}`;

      const embedding = await embeddingService.embedText(embeddingPrompt);

      await repository.upsertDocument({
        slug: item.slug,
        locale: item.locale,
        title: item.title,
        category: item.category,
        language: item.locale,
        isActive: true,
        content: item.content,
        metadata: item.metadata ?? {},
        embedding,
      });

      console.log(`✔ Seeded [${item.locale}]: ${item.slug}`);
    }

    console.log("Seed completed successfully.");
  } finally {
    await closeDbPool();
  }
}

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exitCode = 1;
});