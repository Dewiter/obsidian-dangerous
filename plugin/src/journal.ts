import { promises as fs } from "fs";
import path from "path";
import { match } from "ts-pattern";
import { JOURNAL_FILE } from "./constants";
import { journalLineSchema, type Cursor, type JournalLine } from "./data";

export async function readNewEvents(dir: string, cursor: Cursor | null) {
  const names = (await fs.readdir(dir)).filter((name) => JOURNAL_FILE.test(name));
  const files = await Promise.all(
    names.map(async (name) => ({
      name,
      mtime: (await fs.stat(path.join(dir, name))).mtimeMs,
    })),
  );
  files.sort((a, b) => a.mtime - b.mtime || a.name.localeCompare(b.name));

  const pending = match(cursor)
    .with(null, () => files)
    .otherwise((current) =>
      match(files.findIndex((file) => file.name === current.file))
        .with(-1, () => files.filter((file) => file.name > current.file))
        .otherwise((known) => files.slice(known)),
    );

  const events: JournalLine[] = [];
  let next = cursor;

  for (const file of pending) {
    const offset = match(next)
      .with({ file: file.name }, (current) => current.offset)
      .otherwise(() => 0);
    const buffer = await fs.readFile(path.join(dir, file.name));
    const end = buffer.lastIndexOf(0x0a) + 1;
    const lines = buffer
      .subarray(offset, Math.max(end, offset))
      .toString("utf8")
      .split("\n")
      .map((raw) => raw.trim())
      .filter((text) => text !== "");

    for (const text of lines) {
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        json = undefined;
      }
      match(journalLineSchema.safeParse(json))
        .with({ success: true }, (parsed) => {
          events.push(parsed.data);
        })
        .with({ success: false }, () => {
          console.warn(`obsidian-dangerous: skipped unreadable line in ${file.name}`);
        })
        .exhaustive();
    }

    next = { file: file.name, offset: Math.max(end, offset) };
  }

  return { events, cursor: next };
}
