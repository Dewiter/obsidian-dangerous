import { P, match } from "ts-pattern";
import { FOLDERS } from "../constants";
import { arrivalSchema } from "../data";
import { ARRIVAL_VERBS } from "./constants";
import { dateTime, handle, link, log, notePath } from "./helpers";

export const arrival = handle(arrivalSchema, (line, root) => {
  const system = notePath(root, FOLDERS.systems, line.StarSystem);
  const distance = match(line.JumpDist)
    .with(P.number, (jump) => ` (${jump.toFixed(2)} ly)`)
    .otherwise(() => "");
  return [
    {
      kind: "upsert",
      path: system,
      title: line.StarSystem,
      visitedAt: dateTime(line.timestamp),
      frontmatter: {
        system: line.StarSystem,
        system_address: line.SystemAddress,
        star_pos: line.StarPos,
        allegiance: line.SystemAllegiance,
        economy: line.SystemEconomy_Localised,
        government: line.SystemGovernment_Localised,
        security: line.SystemSecurity_Localised,
        population: line.Population,
        controlling_faction: line.SystemFaction?.Name,
      },
    },
    log(root, line, `${ARRIVAL_VERBS[line.event]} ${link(system, line.StarSystem)}${distance}`),
  ];
});
