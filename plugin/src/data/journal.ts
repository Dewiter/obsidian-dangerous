import * as z from "zod";

export const journalLineSchema = z.looseObject({
  timestamp: z.string(),
  event: z.string(),
});

export type JournalLine = z.infer<typeof journalLineSchema>;

export const factionSchema = z.object({
  Name: z.string(),
});

export type Faction = z.infer<typeof factionSchema>;

export const loadGameSchema = z.object({
  timestamp: z.string(),
  event: z.literal("LoadGame"),
  Commander: z.string(),
  Ship: z.string(),
  Ship_Localised: z.string().optional(),
  ShipName: z.string().optional(),
  ShipIdent: z.string().optional(),
  GameMode: z.string().optional(),
  Credits: z.number(),
});

export type LoadGame = z.infer<typeof loadGameSchema>;

export const arrivalSchema = z.object({
  timestamp: z.string(),
  event: z.enum(["Location", "FSDJump", "CarrierJump"]),
  StarSystem: z.string(),
  SystemAddress: z.number(),
  StarPos: z.tuple([z.number(), z.number(), z.number()]),
  SystemAllegiance: z.string().optional(),
  SystemEconomy_Localised: z.string().optional(),
  SystemGovernment_Localised: z.string().optional(),
  SystemSecurity_Localised: z.string().optional(),
  Population: z.number().optional(),
  SystemFaction: factionSchema.optional(),
  JumpDist: z.number().optional(),
});

export type Arrival = z.infer<typeof arrivalSchema>;

export const dockedSchema = z.object({
  timestamp: z.string(),
  event: z.literal("Docked"),
  StationName: z.string(),
  StationType: z.string(),
  StarSystem: z.string(),
  MarketID: z.number(),
  StationFaction: factionSchema.optional(),
  StationEconomy_Localised: z.string().optional(),
  DistFromStarLS: z.number().optional(),
});

export type Docked = z.infer<typeof dockedSchema>;
