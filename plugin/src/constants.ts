import { settingsSchema } from "./data";

export const DEFAULT_SETTINGS = settingsSchema.parse({});

export const FOLDERS = {
  sessions: "Sessions",
  systems: "Systems",
  stations: "Stations",
  commanders: "Commanders",
  missions: "Missions",
};

export const JOURNAL_FILE = /^Journal\..+\.log$/;

export const UNSAFE_NAME = /[\\/:*?"<>|#^[\]]/g;
