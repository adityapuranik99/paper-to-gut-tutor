export type PaperStatus =
  | 'ingested'
  | 'in_progress'
  | 'understood'
  | 'blog_draft'
  | 'blogged';

export interface PaperMetadata {
  schema_version: 1;
  id: string;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  arxiv: string;
  status: PaperStatus;
  tags: string[];
  concepts: string[];
  lineage: {
    builds_on: string[];
    inspired: string[];
  };
  custom_annotations: string[];
  created: string;
  last_chat: string;
}

export interface ChatMessage {
  id: string;
  role: 'system' | 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ChatHistory {
  schema_version: 1;
  paper_id: string;
  messages: ChatMessage[];
}

export interface UnderstandingSection {
  title: string;
  body: string;
}

export type GraphEdgeType =
  | 'builds_on'
  | 'improves'
  | 'contradicts'
  | 'shares_concept'
  | 'same_author'
  | 'custom';

export interface GraphNode {
  id: string;
  title: string;
  year: number;
  status: PaperStatus;
  tags: string[];
  concepts: string[];
  last_chat: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: GraphEdgeType;
  label: string;
  dedupe_key: string;
  provenance: {
    mode: 'generated' | 'manual';
    rule: string;
    details: string;
  };
}

export interface EventRecord {
  schema_version: 1;
  event_id: string;
  event_type: string;
  timestamp_utc: string;
  actor: string;
  command: string;
  dry_run: boolean;
  paper_id: string | null;
  changes: Array<{
    path: string;
    before_sha256: string | null;
    after_sha256: string | null;
  }>;
}
