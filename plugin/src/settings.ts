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
      .addText((text) => {
        text
          .setPlaceholder("/path/to/Saved Games/Frontier Developments/Elite Dangerous")
          .setValue(this.plugin.settings.journalDir);
        text.inputEl.addEventListener("change", async () => {
          this.plugin.settings.journalDir = text.getValue().trim();
          text.setValue(this.plugin.settings.journalDir);
          await this.plugin.save();
        });
      });

    new Setting(this.containerEl)
      .setName("Notes folder")
      .setDesc("Vault folder the plugin writes into.")
      .addText((text) => {
        text.setValue(this.plugin.settings.notesFolder);
        text.inputEl.addEventListener("change", async () => {
          this.plugin.settings.notesFolder = settingsSchema.shape.notesFolder.parse(
            text.getValue().trim().replace(/\/+$/, ""),
          );
          text.setValue(this.plugin.settings.notesFolder);
          await this.plugin.save();
        });
      });

    new Setting(this.containerEl)
      .setName("Poll interval")
      .setDesc("Seconds between checks for new journal lines.")
      .addText((text) => {
        text.setValue(String(this.plugin.settings.pollSeconds));
        text.inputEl.addEventListener("change", async () => {
          this.plugin.settings.pollSeconds = settingsSchema.shape.pollSeconds.parse(Number(text.getValue()));
          text.setValue(String(this.plugin.settings.pollSeconds));
          await this.plugin.save();
          this.plugin.restartPolling();
        });
      });

    new Setting(this.containerEl)
      .setName("API URL")
      .setDesc("Dangerous API base URL, used to add EDDN market data to station notes. Leave empty to turn it off.")
      .addText((text) => {
        text.setPlaceholder("http://localhost:8000").setValue(this.plugin.settings.apiUrl);
        text.inputEl.addEventListener("change", async () => {
          this.plugin.settings.apiUrl = text.getValue().trim().replace(/\/+$/, "");
          text.setValue(this.plugin.settings.apiUrl);
          await this.plugin.save();
        });
      });

    new Setting(this.containerEl)
      .setName("API key")
      .setDesc("Key from POST /api-keys. When set, journal events are pushed to the API. Leave empty to turn it off.")
      .addText((text) => {
        text.inputEl.type = "password";
        text.setPlaceholder("dgr_...").setValue(this.plugin.settings.apiKey);
        text.inputEl.addEventListener("change", async () => {
          this.plugin.settings.apiKey = text.getValue().trim();
          text.setValue(this.plugin.settings.apiKey);
          await this.plugin.save();
        });
      });
  }
}
