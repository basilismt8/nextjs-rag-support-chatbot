import { Pool } from "pg";
import { AppError } from "@/services/errors";

export type DocumentLocale = "el" | "en";

export interface SupportDocumentInput {
  slug: string;
  locale?: DocumentLocale;
  title: string;
  category: string;
  language?: string;
  isActive?: boolean;
  content: string;
  metadata?: Record<string, unknown>;
  embedding: number[];
}

export interface SimilarSupportDocument {
  id: number;
  slug: string;
  locale: DocumentLocale;
  title: string;
  category: string;
  content: string;
  similarity: number;
}

const globalForPg = globalThis as unknown as { pgPool?: Pool };

export function getDbPool(): Pool {
  if (globalForPg.pgPool) {
    return globalForPg.pgPool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new AppError(
      "CONFIGURATION_ERROR",
      500,
      "Server is missing required configuration."
    );
  }

  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: 5000,
    query_timeout: 8000,
  });

  // Idle clients can be terminated by the server at any time; without a
  // listener `pg` would re-throw the error and crash the Node process.
  pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error:", error.message);
  });

  if (process.env.NODE_ENV !== "production") {
    globalForPg.pgPool = pool;
  }

  return pool;
}

export async function closeDbPool(): Promise<void> {
  if (globalForPg.pgPool) {
    await globalForPg.pgPool.end();
    globalForPg.pgPool = undefined;
  }
}

function toPgVectorLiteral(values: number[]): string {
  return `[${values.join(",")}]`;
}

export class SupportDocumentRepository {
  async upsertDocument(doc: SupportDocumentInput): Promise<void> {
    const pool = getDbPool();
    const vectorLiteral = toPgVectorLiteral(doc.embedding);
    const locale: DocumentLocale = doc.locale ?? (doc.language === "en" ? "en" : "el");

    await pool.query(
      `
      INSERT INTO support_documents (
        slug,
        locale,
        title,
        category,
        language,
        is_active,
        content,
        metadata,
        embedding,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::vector, NOW())
      ON CONFLICT (slug, locale) DO UPDATE SET
        title = EXCLUDED.title,
        category = EXCLUDED.category,
        language = EXCLUDED.language,
        is_active = EXCLUDED.is_active,
        content = EXCLUDED.content,
        metadata = EXCLUDED.metadata,
        embedding = EXCLUDED.embedding,
        updated_at = NOW()
      `,
      [
        doc.slug,
        locale,
        doc.title,
        doc.category,
        doc.language ?? locale,
        doc.isActive ?? true,
        doc.content,
        JSON.stringify(doc.metadata ?? {}),
        vectorLiteral,
      ]
    );
  }

  async findSimilarDocuments(params: {
    queryEmbedding: number[];
    category?: string;
    locale?: DocumentLocale;
    limit?: number;
  }): Promise<SimilarSupportDocument[]> {
    const pool = getDbPool();
    const vectorLiteral = toPgVectorLiteral(params.queryEmbedding);
    const limit = params.limit ?? 3;
    const locale: DocumentLocale = params.locale ?? "el";

    const values: unknown[] = [vectorLiteral, locale];
    let categoryFilterSql = "";

    if (params.category) {
      values.push(params.category);
      categoryFilterSql = `AND category = $${values.length}`;
    }

    values.push(limit);
    const limitParamIndex = values.length;

    const result = await pool.query<SimilarSupportDocument>(
      `
      SELECT
        id,
        slug,
        locale,
        title,
        category,
        content,
        1 - (embedding <=> $1::vector) AS similarity
      FROM support_documents
      WHERE is_active = true
        AND embedding IS NOT NULL
        AND locale = $2
        ${categoryFilterSql}
      ORDER BY embedding <=> $1::vector
      LIMIT $${limitParamIndex}
      `,
      values
    );

    return result.rows;
  }
}