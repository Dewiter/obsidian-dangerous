import { type App, TFile, normalizePath } from "obsidian";
import { P, match } from "ts-pattern";
import type { WriteOp } from "./data";

async function ensureFile(app: App, path: string, initial: string): Promise<TFile> {
  return match(app.vault.getAbstractFileByPath(path))
    .with(P.instanceOf(TFile), async (existing) => existing)
    .otherwise(async () => {
      const folder = path.slice(0, path.lastIndexOf("/"));
      if (folder !== "" && !(await app.vault.adapter.exists(folder))) {
        await app.vault.adapter.mkdir(folder);
      }
      if (!(await app.vault.adapter.exists(path))) {
        await app.vault.adapter.write(path, initial);
      }
      let created = app.vault.getAbstractFileByPath(path);
      for (let attempt = 0; attempt < 20 && !(created instanceof TFile); attempt++) {
        await new Promise((resolve) => window.setTimeout(resolve, 100));
        created = app.vault.getAbstractFileByPath(path);
      }
      return match(created)
        .with(P.instanceOf(TFile), (file) => file)
        .otherwise(() => {
          throw new Error(`Obsidian did not index ${path}`);
        });
    });
}

export async function applyOps(app: App, ops: WriteOp[]) {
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
            match(value)
              .with(P.union(undefined, ""), () => {})
              .otherwise((present) => {
                frontmatter[key] = present;
              });
          }
          match(upsert.visitedAt)
            .with(P.string, (visitedAt) => {
              frontmatter.first_visit ??= visitedAt;
              frontmatter.last_visit = visitedAt;
              frontmatter.visits = (Number(frontmatter.visits) || 0) + 1;
            })
            .otherwise(() => {});
        });
      })
      .with({ kind: "section" }, async (section) => {
        const file = await ensureFile(app, path, `# ${section.title}\n`);
        const start = `<!-- dangerous:${section.id}:start -->`;
        const end = `<!-- dangerous:${section.id}:end -->`;
        const block = `${start}\n${section.body}\n${end}`;
        const existing = new RegExp(`${start}[\\s\\S]*?${end}`);
        await app.vault.process(file, (data) =>
          existing.test(data)
            ? data.replace(existing, () => block)
            : `${data}${data.endsWith("\n") ? "" : "\n"}\n${block}\n`,
        );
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
