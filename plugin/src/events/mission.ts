import { P, match } from "ts-pattern";
import { FOLDERS } from "../constants";
import { missionAcceptedSchema, missionCompletedSchema, missionEndedSchema } from "../data";
import { MISSION_ENDINGS } from "./constants";
import { credits, dateTime, handle, link, log, notePath } from "./helpers";

const missionPath = (root: string, id: number) => notePath(root, FOLDERS.missions, String(id));

const missionType = (name: string) => name.replace(/^Mission_/, "").replace(/_name$/i, "");

const missionTitle = (mission: { Name: string; LocalisedName?: string }) =>
  mission.LocalisedName ?? `${missionType(mission.Name).replace(/_/g, " ")} mission`;

const missionAliases = (mission: { LocalisedName?: string }) =>
  match(mission.LocalisedName)
    .with(P.string, (name) => [name])
    .otherwise(() => undefined);

export const missionAccepted = handle(missionAcceptedSchema, (mission, root) => {
  const path = missionPath(root, mission.MissionID);
  const title = missionTitle(mission);
  const reward = match(mission.Reward)
    .with(P.number, (amount) => ` for ${credits(amount)}`)
    .otherwise(() => "");
  return [
    {
      kind: "upsert",
      path,
      title,
      frontmatter: {
        aliases: missionAliases(mission),
        mission: mission.LocalisedName,
        mission_id: mission.MissionID,
        mission_type: missionType(mission.Name),
        faction: mission.Faction,
        status: "active",
        accepted: dateTime(mission.timestamp),
        expiry: match(mission.Expiry)
          .with(P.string, (expiry) => dateTime(expiry))
          .otherwise(() => undefined),
        destination_system: match(mission.DestinationSystem)
          .with(P.string, (system) => link(notePath(root, FOLDERS.systems, system), system))
          .otherwise(() => undefined),
        destination_station: match(mission)
          .with({ DestinationSystem: P.string, DestinationStation: P.string }, (target) =>
            link(notePath(root, FOLDERS.stations, target.DestinationSystem, target.DestinationStation), target.DestinationStation),
          )
          .otherwise(() => undefined),
        commodity: mission.Commodity_Localised,
        count: mission.Count,
        passengers: mission.PassengerCount,
        target: mission.Target_Localised,
        kill_count: mission.KillCount,
        influence: mission.Influence,
        reputation: mission.Reputation,
        reward: mission.Reward,
        wing: mission.Wing,
      },
    },
    log(root, mission, `Accepted ${link(path, title)} from ${mission.Faction}${reward}`),
  ];
});

export const missionCompleted = handle(missionCompletedSchema, (mission, root) => {
  const path = missionPath(root, mission.MissionID);
  const title = missionTitle(mission);
  const reward = match(mission.Reward)
    .with(P.number, (amount) => ` (+${credits(amount)})`)
    .otherwise(() => "");
  return [
    {
      kind: "upsert",
      path,
      title,
      frontmatter: {
        aliases: missionAliases(mission),
        mission: mission.LocalisedName,
        mission_id: mission.MissionID,
        faction: mission.Faction,
        status: "completed",
        completed: dateTime(mission.timestamp),
        reward: mission.Reward,
      },
    },
    log(root, mission, `Completed ${link(path, title)}${reward}`),
  ];
});

export const missionEnded = handle(missionEndedSchema, (mission, root) => {
  const path = missionPath(root, mission.MissionID);
  const title = missionTitle(mission);
  const ending = MISSION_ENDINGS[mission.event];
  const fine = match(mission.Fine)
    .with(P.number.positive(), (amount) => ` (fined ${credits(amount)})`)
    .otherwise(() => "");
  return [
    {
      kind: "upsert",
      path,
      title,
      frontmatter: {
        aliases: missionAliases(mission),
        mission: mission.LocalisedName,
        mission_id: mission.MissionID,
        status: ending.status,
        [ending.status]: dateTime(mission.timestamp),
        fine: mission.Fine,
      },
    },
    log(root, mission, `${ending.verb} ${link(path, title)}${fine}`),
  ];
});
