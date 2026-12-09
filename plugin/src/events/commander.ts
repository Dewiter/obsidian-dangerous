import { P, match } from "ts-pattern";
import { FOLDERS } from "../constants";
import { loadGameSchema } from "../data";
import { dateTime, handle, link, log, notePath } from "./helpers";

export const loadGame = handle(loadGameSchema, (game, root) => {
  const commander = notePath(root, FOLDERS.commanders, game.Commander);
  const ship = game.Ship_Localised ?? game.Ship;
  const flying = match(game.ShipName)
    .with(P.string.minLength(1), (name) => `*${name}* (${ship})`)
    .otherwise(() => ship);
  const mode = match(game.GameMode)
    .with(P.string.minLength(1), (gameMode) => `, ${gameMode} mode`)
    .otherwise(() => "");
  return [
    {
      kind: "upsert",
      path: commander,
      title: `CMDR ${game.Commander}`,
      frontmatter: {
        commander: game.Commander,
        ship,
        ship_name: game.ShipName,
        ship_ident: game.ShipIdent,
        game_mode: game.GameMode,
        credits: game.Credits,
        last_login: dateTime(game.timestamp),
      },
    },
    log(root, game, `Logged in as ${link(commander, `CMDR ${game.Commander}`)} flying ${flying}${mode}`),
  ];
});
