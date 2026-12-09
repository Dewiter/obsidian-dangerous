import type { Arrival, MissionEnded } from "../data";

export const ARRIVAL_VERBS: Record<Arrival["event"], string> = {
  Location: "Located in",
  FSDJump: "Jumped to",
  CarrierJump: "Carrier jumped to",
};

export const MISSION_ENDINGS: Record<MissionEnded["event"], { status: string; verb: string }> = {
  MissionFailed: { status: "failed", verb: "Failed" },
  MissionAbandoned: { status: "abandoned", verb: "Abandoned" },
};
