import os from "os";
import path from "path";
import { FileSystemAdapter, Notice, Plugin, TFile } from "obsidian";
import { P, match } from "ts-pattern";
import { DEFAULT_SETTINGS } from "./constants";
import { toOps } from "./events";
import { readNewEvents } from "./journal";
import { resolveMarkets, writeOps } from "./market";
import { pushEvents } from "./push";
import { pluginDataSchema, type Cursor, type Settings } from "./data";
import { SettingsTab } from "./settings";
import { applyOps } from "./vault";

export default class DangerousPlugin extends Plugin {
  settings: Settings = DEFAULT_SETTINGS;
  cursor: Cursor | null = null;
  pushCursor: Cursor | null = null;
  syncing = false;
  lastError: string | null = null;
  pollId: number | null = null;

  async onload() {
    const data = pluginDataSchema.parse(await this.loadData());
    this.settings = data.settings;
    this.cursor = data.cursor;
    this.pushCursor = data.pushCursor;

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

    this.addCommand({
      id: "refresh-market",
      name: "Refresh market for this station",
      callback: async () => {
        const file = this.app.workspace.getActiveFile();
        const marketId = match(file)
          .with(P.instanceOf(TFile), (active) => this.app.metadataCache.getFileCache(active)?.frontmatter?.market_id)
          .otherwise(() => undefined);
        await match({ apiUrl: this.settings.apiUrl, file, marketId })
          .with({ apiUrl: "" }, async () => {
            new Notice("Obsidian Dangerous: set the API URL in settings first.");
          })
          .with({ apiUrl: P.string, file: P.instanceOf(TFile), marketId: P.number }, async (target) => {
            const markets = await resolveMarkets(target.apiUrl, [
              { kind: "market", path: target.file.path, title: target.file.basename, marketId: target.marketId },
            ]);
            await applyOps(this.app, markets.sections);
            match(markets.errors[0])
              .with(P.string, (message) => new Notice(`Obsidian Dangerous: market data unavailable (${message}).`, 10000))
              .otherwise(() => new Notice("Obsidian Dangerous: market updated."));
          })
          .otherwise(async () => {
            new Notice("Obsidian Dangerous: open a station note with a market_id first.");
          });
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

  report(manual: boolean, message: string) {
    if (manual || message !== this.lastError) new Notice(`Obsidian Dangerous: ${message}.`, 10000);
    this.lastError = message;
  }

  async save() {
    await this.saveData({ settings: this.settings, cursor: this.cursor, pushCursor: this.pushCursor });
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
          await applyOps(this.app, writeOps(ops));
          this.cursor = result.cursor;
          await this.save();
          this.lastError = null;
          console.info(`obsidian-dangerous: read ${result.events.length} events from ${journalDir}`);
          if (state.manual) new Notice(`Obsidian Dangerous: ${result.events.length} journal events read.`);
          const markets = await resolveMarkets(this.settings.apiUrl, ops);
          await applyOps(this.app, markets.sections);
          match(markets.errors[0])
            .with(P.string, (message) => this.report(state.manual, `market data unavailable (${message})`))
            .otherwise(() => {});
          await match({ apiUrl: this.settings.apiUrl, apiKey: this.settings.apiKey })
            .with({ apiUrl: "" }, async () => {})
            .with({ apiKey: "" }, async () => {})
            .otherwise(async (target) => {
              try {
                const pending = await readNewEvents(journalDir, this.pushCursor);
                const stored = await pushEvents(target.apiUrl, target.apiKey, pending.events);
                this.pushCursor = pending.cursor;
                await this.save();
                if (state.manual) new Notice(`Obsidian Dangerous: ${stored} new events pushed to the API.`);
              } catch (error) {
                console.error("obsidian-dangerous: push failed", error);
                this.report(state.manual, `push failed (${String(error)})`);
              }
            });
        } catch (error) {
          console.error("obsidian-dangerous: sync failed", error);
          this.report(state.manual, `sync failed (${String(error)})`);
        } finally {
          this.syncing = false;
        }
      });
  }
}
