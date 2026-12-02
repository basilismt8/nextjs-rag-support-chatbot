CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS support_documents (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL,
  locale VARCHAR(5) NOT NULL DEFAULT 'el',
  title VARCHAR(200) NOT NULL,
  category VARCHAR(50) NOT NULL,          -- π.χ. 'returns', 'shipping', 'payments', 'warranty', 'orders'
  language VARCHAR(10) NOT NULL DEFAULT 'el',
  is_active BOOLEAN NOT NULL DEFAULT true,
  content TEXT NOT NULL,                  -- το πραγματικό κείμενο που πάει στο prompt του LLM
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  embedding vector(768),                  -- διάσταση που επιστρέφει το gemini-embedding-001
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT support_documents_slug_locale_key UNIQUE (slug, locale)
);

-- Ευρετήρια για κλασικά φίλτρα (κατηγορία, γλώσσα/locale, ενεργά έγγραφα)
CREATE INDEX IF NOT EXISTS idx_support_docs_category_active
  ON support_documents (category, is_active);

CREATE INDEX IF NOT EXISTS idx_support_docs_locale
  ON support_documents (locale);

-- HNSW index για γρήγορη αναζήτηση διανυσμάτων (cosine distance)
CREATE INDEX IF NOT EXISTS idx_support_docs_embedding_hnsw
  ON support_documents
  USING hnsw (embedding vector_cosine_ops);