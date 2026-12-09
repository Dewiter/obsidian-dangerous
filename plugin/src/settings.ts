import { type App, PluginSettingTab, Setting } from "obsidian";
import type DangerousPlugin from "./main";
import { settingsSchema } from "./data";

export class SettingsTab extends PluginSettingTab {
  plugin: DangerousPlugin;

  constructor(app: App, plugin: DangerousPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    this.containerEl.empty();

    new Setting(this.containerEl)
      .setName("Journal folder")
      .setDesc("Folder holding Journal.*.log files. Absolute, ~/..., or relative to this vault's folder.")
      .addText((text) =>
        text
          .setPlaceholder("/path/to/Saved Games/Frontier Developments/Elite Dangerous")
          .setValue(this.plugin.settings.journalDir)
          .onChange(async (value) => {
            this.plugin.settings.journalDir = value.trim();
            await this.plugin.save();
          }),
      );

    new Setting(this.containerEl)
      .setName("Notes folder")
      .setDesc("Vault folder the plugin writes into.")
      .addText((text) =>
        text.setValue(this.plugin.settings.notesFolder).onChange(async (value) => {
          this.plugin.settings.notesFolder = settingsSchema.shape.notesFolder.parse(value.trim().replace(/\/+$/, ""));
          await this.plugin.save();
        }),
      );

    new Setting(this.containerEl)
      .setName("Poll interval")
      .setDesc("Seconds between checks for new journal lines.")
      .addText((text) =>
        text.setValue(String(this.plugin.settings.pollSeconds)).onChange(async (value) => {
          this.plugin.settings.pollSeconds = settingsSchema.shape.pollSeconds.parse(Number(value));
          await this.plugin.save();
          this.plugin.restartPolling();
        }),
      );
  }
}
