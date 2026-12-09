import { P, match } from "ts-pattern";
import type { JournalLine, NoteOp } from "../data";
import { loadGame } from "./commander";
import { missionAccepted, missionCompleted, missionEnded } from "./mission";
import { docked } from "./station";
import { arrival } from "./system";

export const toOps = (line: JournalLine, root: string): NoteOp[] =>
  match(line.event)
    .with("LoadGame", () => loadGame(line, root))
    .with(P.union("Location", "FSDJump", "CarrierJump"), () => arrival(line, root))
    .with("Docked", () => docked(line, root))
    .with("MissionAccepted", () => missionAccepted(line, root))
    .with("MissionCompleted", () => missionCompleted(line, root))
    .with(P.union("MissionFailed", "MissionAbandoned"), () => missionEnded(line, root))
    .otherwise(() => []);
