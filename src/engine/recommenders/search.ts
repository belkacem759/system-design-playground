import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  SEARCH RECOMMENDER (NEW)
//  The core judgment: when is Postgres full-text enough vs. when
//  do you need a dedicated search engine (Elasticsearch/OpenSearch)?
// ============================================================

export function recommendSearch(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  // Vector dataShape: semantic search overlaps with the DB choice.
  if (s.dataShape === 'vector') {
    return {
      pick: 'Vector / hybrid search (pgvector or a vector DB; OpenSearch for hybrid)',
      why: 'Semantic similarity, not keyword matching, is the goal → an ANN index. For keyword + semantic together, a hybrid engine (OpenSearch/Elasticsearch with k-NN, or Vertex AI Search) blends lexical and vector scores.',
      tradeoffs:
        'Embeddings must be kept in sync with the source; relevance tuning (chunking, hybrid weighting, recall) is ongoing work, not a one-time setup.',
      examples:
        'RAG, semantic product search, recommendations, support-article retrieval.',
      alternatives:
        'pgvector if the corpus is small and lives beside relational data; a dedicated vector DB at scale.',
      reasons: [
        r(
          'dataShape',
          'Vector data → similarity (ANN) search, optionally hybridized with keyword search.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['search', 'vector-db'],
    };
  }

  // The over-engineering guardrail: small/relational text search is a Postgres
  // feature, not a new system.
  if (sig.small || (!sig.large && s.dataShape === 'relational')) {
    return {
      pick: 'Postgres full-text search (tsvector + GIN index)',
      why: 'For modest corpora and straightforward keyword search, Postgres FTS (tsvector/tsquery with a GIN index) handles it inside the database you already run — no second system, no sync pipeline.',
      tradeoffs:
        'Weaker at fuzzy/typo tolerance, relevance ranking, faceting, and very large indexes than a dedicated engine. Heavy search load competes with OLTP on the same box.',
      examples:
        'In-app search for small/mid catalogs, docs, comments, internal tools.',
      alternatives:
        'Add pg_trgm for fuzzy matching; move to Elasticsearch/OpenSearch when relevance, facets, or scale outgrow Postgres.',
      reasons: [
        r(
          'principle',
          'Modest scale / simple keyword search → keep it in Postgres; don’t run a search cluster you don’t need.',
        ),
        ...(s.dataShape === 'relational'
          ? [
              r(
                'dataShape',
                'Data already lives in a relational DB → FTS avoids a second store + sync.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: [],
    };
  }

  return {
    pick: 'Dedicated search engine (Elasticsearch / OpenSearch)',
    why: 'Large corpora or rich search needs — relevance scoring, faceting/aggregations, typo tolerance, autocomplete, highlighting — are what an inverted-index engine is built for, and it scales search independently of your primary DB.',
    tradeoffs:
      'A second system to operate and keep in sync (CDC / dual writes); cluster sizing, shard strategy, and mapping design are real work; it is not a source of truth — reindex from the DB.',
    examples:
      'Marketplace/product search, log analytics (ELK), large document search, autocomplete at scale.',
    alternatives:
      'Postgres FTS if needs are simpler than they look; Algolia/Typesense (managed) to cut ops; Vertex AI Search / Azure AI Search for managed relevance.',
    reasons: [
      r(
        'scale',
        'Large corpus / high query volume → a dedicated index scales search apart from the primary DB.',
      ),
      r(
        'interaction',
        'Rich relevance, facets, and typo tolerance exceed what Postgres FTS does well.',
      ),
    ],
    confidence: 'high',
    capabilities: ['search'],
  };
}
