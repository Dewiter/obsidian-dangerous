import * as z from "zod";

export const marketCommoditySchema = z.object({
  name: z.string(),
  display_name: z.string(),
  category: z.string(),
  buy_price: z.number(),
  sell_price: z.number(),
  stock: z.number(),
  demand: z.number(),
});

export type MarketCommodity = z.infer<typeof marketCommoditySchema>;

export const marketSchema = z.object({
  market_id: z.number(),
  station: z.string(),
  system: z.string(),
  updated_at: z.string(),
  commodities: z.array(marketCommoditySchema),
});

export type Market = z.infer<typeof marketSchema>;
