import { requestUrl } from "obsidian";
import { match } from "ts-pattern";
import { PUSH_BATCH } from "./constants";
import { type JournalLine, pushResultSchema } from "./data";

export async function pushEvents(apiUrl: string, apiKey: string, events: JournalLine[]) {
  let stored = 0;
  for (let start = 0; start < events.length; start += PUSH_BATCH) {
    const response = await requestUrl({
      url: `${apiUrl}/events`,
      method: "POST",
      contentType: "application/json",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ events: events.slice(start, start + PUSH_BATCH) }),
      throw: false,
    });
    stored += match(response.status)
      .with(200, () => pushResultSchema.parse(response.json).stored)
      .with(401, () => {
        throw new Error("API key rejected");
      })
      .otherwise((status) => {
        throw new Error(`API answered ${status}`);
      });
  }
  return stored;
}
