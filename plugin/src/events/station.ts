import { P, match } from "ts-pattern";
import { FOLDERS } from "../constants";
import { dockedSchema } from "../data";
import { dateTime, handle, link, log, notePath } from "./helpers";

export const docked = handle(dockedSchema, (dock, root) => {
  const system = notePath(root, FOLDERS.systems, dock.StarSystem);
  const station = notePath(root, FOLDERS.stations, dock.StarSystem, dock.StationName);
  return [
    {
      kind: "upsert",
      path: station,
      title: dock.StationName,
      visitedAt: dateTime(dock.timestamp),
      frontmatter: {
        station: dock.StationName,
        type: dock.StationType,
        system: link(system, dock.StarSystem),
        market_id: dock.MarketID,
        faction: dock.StationFaction?.Name,
        economy: dock.StationEconomy_Localised,
        distance_ls: match(dock.DistFromStarLS)
            .with(P.number, (distance) => Math.round(distance))
            .otherwise(() => undefined),
      },
    },
    log(root, dock, `Docked at ${link(station, dock.StationName)} in ${link(system, dock.StarSystem)}`),
    {
      kind: "market",
      path: station,
      title: dock.StationName,
      marketId: dock.MarketID,
    },
  ];
});
