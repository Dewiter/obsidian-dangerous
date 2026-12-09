import * as z from "zod";

const missionSchema = z.object({
  timestamp: z.string(),
  MissionID: z.number(),
  Name: z.string(),
  LocalisedName: z.string().optional(),
});

export const missionAcceptedSchema = missionSchema.extend({
  event: z.literal("MissionAccepted"),
  Faction: z.string(),
  Expiry: z.string().optional(),
  DestinationSystem: z.string().optional(),
  DestinationStation: z.string().optional(),
  Commodity_Localised: z.string().optional(),
  Count: z.number().optional(),
  PassengerCount: z.number().optional(),
  Target_Localised: z.string().optional(),
  KillCount: z.number().optional(),
  Influence: z.string().optional(),
  Reputation: z.string().optional(),
  Reward: z.number().optional(),
  Wing: z.boolean().optional(),
});

export type MissionAccepted = z.infer<typeof missionAcceptedSchema>;

export const missionCompletedSchema = missionSchema.extend({
  event: z.literal("MissionCompleted"),
  Faction: z.string().optional(),
  Reward: z.number().optional(),
});

export type MissionCompleted = z.infer<typeof missionCompletedSchema>;

export const missionEndedSchema = missionSchema.extend({
  event: z.enum(["MissionFailed", "MissionAbandoned"]),
  Fine: z.number().optional(),
});

export type MissionEnded = z.infer<typeof missionEndedSchema>;
