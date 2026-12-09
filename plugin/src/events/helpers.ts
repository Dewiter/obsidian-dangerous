import { match } from "ts-pattern";
import * as z from "zod";
import { FOLDERS, UNSAFE_NAME } from "../constants";
import type { JournalLine, NoteOp } from "../data";

export const clean = (name: string) => name.replace(UNSAFE_NAME, "-").trim();

export const notePath = (root: string, ...parts: string[]) => `${root}/${parts.map(clean).join("/")}.md`;

export const link = (path: string, name: string) => `[[${path.slice(0, -3)}|${name}]]`;

export const dateTime = (timestamp: string) => timestamp.slice(0, 19);

export const log = (root: string, line: JournalLine, text: string): NoteOp => ({
  kind: "log",
  path: notePath(root, FOLDERS.sessions, line.timestamp.slice(0, 10)),
  title: `Session ${line.timestamp.slice(0, 10)}`,
  line: `- ${line.timestamp.slice(11, 16)} ${text}`,
});

export const handle =
  <T>(schema: z.ZodType<T>, build: (event: T, root: string) => NoteOp[]) =>
  (line: JournalLine, root: string): NoteOp[] =>
    match(schema.safeParse(line))
      .with({ success: true }, (parsed) => build(parsed.data, root))
      .with({ success: false }, (parsed) => {
        console.warn(`obsidian-dangerous: skipped ${line.event} at ${line.timestamp}\n${z.prettifyError(parsed.error)}`);
        return [];
      })
      .exhaustive();

export const credits = (amount: number) => `${amount.toLocaleString("en-US")} cr`;
