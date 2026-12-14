import * as z from "zod";
import { cursorSchema } from "./cursor";
import { settingsSchema } from "./settings";

export const pluginDataSchema = z
  .object({
    settings: settingsSchema.catch(() => settingsSchema.parse({})),
    cursor: cursorSchema.nullable().catch(null),
    pushCursor: cursorSchema.nullable().catch(null),
  })
  .catch(() => ({ settings: settingsSchema.parse({}), cursor: null, pushCursor: null }));

export type PluginData = z.infer<typeof pluginDataSchema>;
