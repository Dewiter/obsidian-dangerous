import type { Arrival } from "../data";

export const ARRIVAL_VERBS: Record<Arrival["event"], string> = {
  Location: "Located in",
  FSDJump: "Jumped to",
  CarrierJump: "Carrier jumped to",
};
