export type Upsert = {
  kind: "upsert";
  path: string;
  title: string;
  frontmatter: Record<string, unknown>;
  visitedAt?: string;
};

export type Log = {
  kind: "log";
  path: string;
  title: string;
  line: string;
};

export type Section = {
  kind: "section";
  path: string;
  title: string;
  id: string;
  body: string;
};

export type MarketRequest = {
  kind: "market";
  path: string;
  title: string;
  marketId: number;
};

export type WriteOp = Upsert | Log | Section;

export type NoteOp = WriteOp | MarketRequest;
