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
    .otherwise((current) => {
      const known = files.findIndex((file) => file.name === current.file);
      return known >= 0 ? files.slice(known) : files.filter((file) => file.name > current.file);
    });

  const events: JournalLine[] = [];
  let next = cursor;

  for (const file of pending) {
    const offset = next !== null && next.file === file.name ? next.offset : 0;
    const buffer = await fs.readFile(path.join(dir, file.name));
    const end = buffer.lastIndexOf(0x0a) + 1;

    for (const raw of buffer.subarray(offset, Math.max(end, offset)).toString("utf8").split("\n")) {
      const text = raw.trim();
      if (text === "") continue;
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        json = undefined;
      }
      const parsed = journalLineSchema.safeParse(json);
      if (parsed.success) {
        events.push(parsed.data);
      } else {
        console.warn(`obsidian-dangerous: skipped unreadable line in ${file.name}`);
      }
    }

    next = { file: file.name, offset: Math.max(end, offset) };
  }

  return { events, cursor: next };
}
