import { requestUrl } from "obsidian";
import { P, match } from "ts-pattern";
import { MARKET_SECTION } from "./constants";
import { type Market, type MarketRequest, type NoteOp, type WriteOp, marketSchema } from "./data";

const amount = (value: number) => (value > 0 ? value.toLocaleString("en-US") : "—");

export async function fetchMarket(apiUrl: string, marketId: number): Promise<Market | null> {
  const response = await requestUrl({ url: `${apiUrl}/markets/${marketId}`, throw: false });
  return match(response.status)
    .with(200, () => marketSchema.parse(response.json))
    .with(404, () => null)
    .otherwise((status) => {
      throw new Error(`API answered ${status} for market ${marketId}`);
    });
}

export const renderMarket = (market: Market | null) =>
  match(market)
    .with(null, () => "## Market\n\n_No EDDN data for this market yet._")
    .otherwise((current) => {
      const traded = current.commodities
        .filter((commodity) => commodity.stock > 0 || commodity.demand > 0)
        .sort((a, b) => a.category.localeCompare(b.category) || a.display_name.localeCompare(b.display_name));
      const rows = traded.map(
        (commodity) =>
          `| ${commodity.display_name} | ${commodity.category} | ${amount(commodity.buy_price)} | ${amount(commodity.sell_price)} | ${amount(commodity.stock)} | ${amount(commodity.demand)} |`,
      );
      const table = match(rows.length)
        .with(0, () => "_No commodities traded here._")
        .otherwise(() =>
          ["| Commodity | Category | Buy | Sell | Stock | Demand |", "|---|---|--:|--:|--:|--:|", ...rows].join("\n"),
        );
      return `## Market\n\n_EDDN data from ${current.updated_at.slice(0, 16).replace("T", " ")} UTC_\n\n${table}`;
    });

export async function resolveMarkets(apiUrl: string, ops: NoteOp[]) {
  const requests = new Map<number, MarketRequest>();
  for (const op of ops) {
    match(op)
      .with({ kind: "market" }, (request) => {
        requests.set(request.marketId, request);
      })
      .otherwise(() => {});
  }

  const sections: WriteOp[] = [];
  const errors: string[] = [];
  for (const request of match(apiUrl)
    .with("", () => [])
    .otherwise(() => [...requests.values()])) {
    try {
      sections.push({
        kind: "section",
        path: request.path,
        title: request.title,
        id: MARKET_SECTION,
        body: renderMarket(await fetchMarket(apiUrl, request.marketId)),
      });
    } catch (error) {
      console.warn(`obsidian-dangerous: market ${request.marketId} failed`, error);
      errors.push(String(error));
    }
  }

  return { sections, errors };
}

export const writeOps = (ops: NoteOp[]): WriteOp[] =>
  ops.flatMap((op) =>
    match(op)
      .with({ kind: P.union("upsert", "log", "section") }, (write) => [write])
      .with({ kind: "market" }, () => [])
      .exhaustive(),
  );
