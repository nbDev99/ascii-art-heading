import { App, PluginSettingTab, Setting } from "obsidian";
import { AVAILABLE_FONTS, generateAsciiArt, AvailableFont } from "./ascii-generator";
import type AsciiArtHeadingPlugin from "./main";

export type FontSize = "tiny" | "small" | "normal" | "large";
export type ColourMode = "default" | "accent" | "custom";

export interface AsciiArtHeadingSettings {
  defaultFont: AvailableFont;
  showFontName: boolean;
  fontSize: FontSize;
  fullWidth: boolean;
  horizontalScroll: boolean;
  colourMode: ColourMode;
  customColour: string;
}

export const DEFAULT_SETTINGS: AsciiArtHeadingSettings = {
  defaultFont: "Standard",
  showFontName: false,
  fontSize: "normal",
  fullWidth: false,
  horizontalScroll: true,
  colourMode: "default",
  customColour: "#7c3aed",
};

export const FONT_SIZE_OPTIONS: Record<FontSize, { label: string; value: string }> = {
  tiny: { label: "Tiny (0.4em)", value: "0.4em" },
  small: { label: "Small (0.55em)", value: "0.55em" },
  normal: { label: "Normal (0.7em)", value: "0.7em" },
  large: { label: "Large (0.85em)", value: "0.85em" },
};

export const COLOUR_MODE_OPTIONS: Record<ColourMode, string> = {
  default: "Default (theme text colour)",
  accent: "Accent (theme accent colour)",
  custom: "Custom colour",
};

export class AsciiArtHeadingSettingTab extends PluginSettingTab {
  plugin: AsciiArtHeadingPlugin;
  previewEl: HTMLElement | null = null;
  customColourSetting: Setting | null = null;

  constructor(app: App, plugin: AsciiArtHeadingPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    // ASCII Art header
    const headerContainer = containerEl.createDiv({
      cls: "ascii-art-heading-settings-header",
    });
    const headerPre = headerContainer.createEl("pre", {
      cls: "ascii-art-heading-settings-title",
    });
    const headerResult = generateAsciiArt("SETTINGS", { font: "Roman" });
    headerPre.textContent = headerResult.output;

    // Default font setting
    new Setting(containerEl)
      .setName("Default font")
      .setDesc("The default FIGlet font to use when none is specified")
      .addDropdown((dropdown) => {
        AVAILABLE_FONTS.forEach((font) => {
          dropdown.addOption(font, font);
        });
        dropdown.setValue(this.plugin.settings.defaultFont);
        dropdown.onChange(async (value) => {
          this.plugin.settings.defaultFont = value as AvailableFont;
          await this.plugin.saveSettings();
          this.updatePreview();
        });
      });

    // Font size setting
    new Setting(containerEl)
      .setName("Font size")
      .setDesc("Size of the ASCII art text (smaller sizes fit better in narrow views)")
      .addDropdown((dropdown) => {
        Object.entries(FONT_SIZE_OPTIONS).forEach(([key, { label }]) => {
          dropdown.addOption(key, label);
        });
        dropdown.setValue(this.plugin.settings.fontSize);
        dropdown.onChange(async (value) => {
          this.plugin.settings.fontSize = value as FontSize;
          await this.plugin.saveSettings();
          this.plugin.updateStyles();
          this.updatePreview();
        });
      });

    // Colour mode setting
    new Setting(containerEl)
      .setName("Default colour")
      .setDesc("The default colour for ASCII art text")
      .addDropdown((dropdown) => {
        Object.entries(COLOUR_MODE_OPTIONS).forEach(([key, label]) => {
          dropdown.addOption(key, label);
        });
        dropdown.setValue(this.plugin.settings.colourMode);
        dropdown.onChange(async (value) => {
          this.plugin.settings.colourMode = value as ColourMode;
          await this.plugin.saveSettings();
          this.plugin.updateStyles();
          this.updatePreview();
          this.toggleCustomColourVisibility();
        });
      });

    // Custom colour setting
    this.customColourSetting = new Setting(containerEl)
      .setName("Custom colour")
      .setDesc("Hex colour code (e.g., #7c3aed)")
      .addText((text) => {
        text.setPlaceholder("#7c3aed");
        text.setValue(this.plugin.settings.customColour);
        text.onChange(async (value) => {
          // Validate hex colour
          if (/^#[0-9A-Fa-f]{6}$/.test(value) || /^#[0-9A-Fa-f]{3}$/.test(value)) {
            this.plugin.settings.customColour = value;
            await this.plugin.saveSettings();
            this.plugin.updateStyles();
            this.updatePreview();
          }
        });
      })
      .addColorPicker((picker) => {
        picker.setValue(this.plugin.settings.customColour);
        picker.onChange(async (value) => {
          this.plugin.settings.customColour = value;
          await this.plugin.saveSettings();
          this.plugin.updateStyles();
          this.updatePreview();
          // Update the text input
          const textInput = this.customColourSetting?.settingEl.querySelector("input[type='text']") as HTMLInputElement;
          if (textInput) {
            textInput.value = value;
          }
        });
      });

    this.toggleCustomColourVisibility();

    // Full width setting
    new Setting(containerEl)
      .setName("Full width")
      .setDesc("Expand ASCII art beyond the readable line width")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.fullWidth);
        toggle.onChange(async (value) => {
          this.plugin.settings.fullWidth = value;
          await this.plugin.saveSettings();
          this.plugin.updateStyles();
        });
      });

    // Horizontal scroll setting
    new Setting(containerEl)
      .setName("Horizontal scroll")
      .setDesc("Enable horizontal scrolling when content is too wide (prevents wrapping)")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.horizontalScroll);
        toggle.onChange(async (value) => {
          this.plugin.settings.horizontalScroll = value;
          await this.plugin.saveSettings();
          this.plugin.updateStyles();
        });
      });

    // Show font name setting
    new Setting(containerEl)
      .setName("Show font name")
      .setDesc("Display the font name below the ASCII art")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.showFontName);
        toggle.onChange(async (value) => {
          this.plugin.settings.showFontName = value;
          await this.plugin.saveSettings();
        });
      });

    // Font preview section
    new Setting(containerEl).setName("Font preview").setHeading();

    const previewContainer = containerEl.createDiv({
      cls: "ascii-art-heading-preview-container",
    });

    this.previewEl = previewContainer.createEl("pre", {
      cls: "ascii-art-heading-preview",
    });

    this.updatePreview();

    // Buy Me a Coffee section
    containerEl.createEl("hr", { cls: "ascii-art-heading-divider" });

    const supportContainer = containerEl.createDiv({
      cls: "ascii-art-heading-support",
    });

    supportContainer.createEl("p", {
      text: "If you find this plugin useful, consider supporting its development:",
      cls: "ascii-art-heading-support-text",
    });

    const coffeeLink = supportContainer.createEl("a", {
      href: "https://buymeacoffee.com/maframpton",
      cls: "ascii-art-heading-coffee-link",
    });
    coffeeLink.setAttr("target", "_blank");

    const coffeeImg = coffeeLink.createEl("img", {
      cls: "ascii-art-heading-coffee-img",
    });
    coffeeImg.setAttr("src", "https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png");
    coffeeImg.setAttr("alt", "Buy Me A Coffee");
  }

  toggleCustomColourVisibility(): void {
    if (this.customColourSetting) {
      this.customColourSetting.settingEl.style.display =
        this.plugin.settings.colourMode === "custom" ? "" : "none";
    }
  }

  updatePreview(): void {
    if (!this.previewEl) return;

    const result = generateAsciiArt("Preview", {
      font: this.plugin.settings.defaultFont,
    });

    this.previewEl.textContent = result.output;
    this.previewEl.style.fontSize = FONT_SIZE_OPTIONS[this.plugin.settings.fontSize].value;

    // Apply colour to preview
    const colour = this.plugin.getColourValue();
    this.previewEl.style.color = colour;
  }
}
