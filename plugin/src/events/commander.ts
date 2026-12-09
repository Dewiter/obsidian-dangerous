import { FOLDERS } from "../constants";
import { loadGameSchema } from "../data";
import { dateTime, handle, link, log, notePath } from "./helpers";

export const loadGame = handle(loadGameSchema, (game, root) => {
  const commander = notePath(root, FOLDERS.commanders, game.Commander);
  const ship = game.Ship_Localised ?? game.Ship;
  const flying = game.ShipName ? `*${game.ShipName}* (${ship})` : ship;
  const mode = game.GameMode ? `, ${game.GameMode} mode` : "";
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
