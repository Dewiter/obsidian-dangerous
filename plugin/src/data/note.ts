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

export type NoteOp = Upsert | Log;
