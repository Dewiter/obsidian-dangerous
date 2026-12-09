import { type App, TFile, normalizePath } from "obsidian";
import { match } from "ts-pattern";
import type { NoteOp } from "./data";

async function ensureFile(app: App, path: string, initial: string): Promise<TFile> {
  const existing = app.vault.getAbstractFileByPath(path);
  if (existing instanceof TFile) return existing;
  const folder = path.slice(0, path.lastIndexOf("/"));
  if (folder !== "" && !(await app.vault.adapter.exists(folder))) {
    await app.vault.adapter.mkdir(folder);
  }
  if (!(await app.vault.adapter.exists(path))) {
    await app.vault.adapter.write(path, initial);
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    const created = app.vault.getAbstractFileByPath(path);
    if (created instanceof TFile) return created;
    await new Promise((resolve) => window.setTimeout(resolve, 100));
  }
  throw new Error(`Obsidian did not index ${path}`);
}

export async function applyOps(app: App, ops: NoteOp[]) {
  const logs = new Map<string, { title: string; lines: string[] }>();

  for (const op of ops) {
    const path = normalizePath(op.path);

    await match(op)
      .with({ kind: "log" }, async (log) => {
        const entry = logs.get(path) ?? { title: log.title, lines: [] };
        entry.lines.push(log.line);
        logs.set(path, entry);
      })
      .with({ kind: "upsert" }, async (upsert) => {
        const file = await ensureFile(app, path, `# ${upsert.title}\n`);
        await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
          for (const [key, value] of Object.entries(upsert.frontmatter)) {
            if (value !== undefined && value !== "") frontmatter[key] = value;
          }
          if (upsert.visitedAt !== undefined) {
            frontmatter.first_visit ??= upsert.visitedAt;
            frontmatter.last_visit = upsert.visitedAt;
            frontmatter.visits = (Number(frontmatter.visits) || 0) + 1;
          }
        });
      })
      .exhaustive();
  }

  for (const [path, entry] of logs) {
    const file = await ensureFile(app, path, `# ${entry.title}\n\n`);
    await app.vault.process(
      file,
      (data) => `${data}${data.endsWith("\n") ? "" : "\n"}${entry.lines.join("\n")}\n`,
    );
  }
}
