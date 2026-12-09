import os from "os";
import path from "path";
import { FileSystemAdapter, Notice, Plugin } from "obsidian";
import { P, match } from "ts-pattern";
import { DEFAULT_SETTINGS } from "./constants";
import { toOps } from "./events";
import { readNewEvents } from "./journal";
import { pluginDataSchema, type Cursor, type Settings } from "./data";
import { SettingsTab } from "./settings";
import { applyOps } from "./vault";

export default class DangerousPlugin extends Plugin {
  settings: Settings = DEFAULT_SETTINGS;
  cursor: Cursor | null = null;
  syncing = false;
  lastError: string | null = null;
  pollId: number | null = null;

  async onload() {
    const data = pluginDataSchema.parse(await this.loadData());
    this.settings = data.settings;
    this.cursor = data.cursor;

    this.addSettingTab(new SettingsTab(this.app, this));

    this.addCommand({
      id: "sync-journal",
      name: "Sync journal now",
      callback: () => this.sync(true),
    });

    this.addCommand({
      id: "reimport-journals",
      name: "Re-import all journals (duplicates existing log lines)",
      callback: async () => {
        this.cursor = null;
        await this.save();
        await this.sync(true);
      },
    });

    this.restartPolling();
    this.app.workspace.onLayoutReady(() => this.sync(false));
  }

  restartPolling() {
    match(this.pollId)
      .with(P.number, (id) => window.clearInterval(id))
      .otherwise(() => {});
    this.pollId = this.registerInterval(
      window.setInterval(() => this.sync(false), this.settings.pollSeconds * 1000),
    );
  }

  async save() {
    await this.saveData({ settings: this.settings, cursor: this.cursor });
  }

  async sync(manual: boolean) {
    await match({ journalDir: this.settings.journalDir, syncing: this.syncing, manual })
      .with({ journalDir: "", manual: true }, async () => {
        new Notice("Obsidian Dangerous: set the journal folder in settings first.");
      })
      .with({ journalDir: "" }, async () => {})
      .with({ syncing: true, manual: true }, async () => {
        new Notice("Obsidian Dangerous: a sync is already running.");
      })
      .with({ syncing: true }, async () => {})
      .otherwise(async (state) => {
        this.syncing = true;
        try {
          const vaultDir = match(this.app.vault.adapter)
            .with(P.instanceOf(FileSystemAdapter), (adapter) => adapter.getBasePath())
            .otherwise(() => "");
          const journalDir = path.resolve(vaultDir, state.journalDir.replace(/^~(?=$|\/)/, os.homedir()));
          const result = await readNewEvents(journalDir, this.cursor);
          const ops = result.events.flatMap((line) => toOps(line, this.settings.notesFolder));
          await applyOps(this.app, ops);
          this.cursor = result.cursor;
          await this.save();
          this.lastError = null;
          console.info(`obsidian-dangerous: read ${result.events.length} events from ${journalDir}`);
          if (state.manual) new Notice(`Obsidian Dangerous: ${result.events.length} journal events read.`);
        } catch (error) {
          const message = String(error);
          console.error("obsidian-dangerous: sync failed", error);
          if (state.manual || message !== this.lastError) {
            new Notice(`Obsidian Dangerous: sync failed (${message}).`, 10000);
          }
          this.lastError = message;
        } finally {
          this.syncing = false;
        }
      });
  }
}
