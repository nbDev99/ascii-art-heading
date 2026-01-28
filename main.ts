import { Plugin, MarkdownPostProcessorContext } from "obsidian";
import {
  generateAsciiArt,
  normaliseFont,
  Alignment,
  AvailableFont,
} from "./ascii-generator";
import {
  AsciiArtHeadingSettings,
  AsciiArtHeadingSettingTab,
  DEFAULT_SETTINGS,
  FONT_SIZE_OPTIONS,
} from "./settings";

interface ParsedCodeBlock {
  title: string;
  font?: AvailableFont;
  align?: Alignment;
  colour?: string;
}

export default class AsciiArtHeadingPlugin extends Plugin {
  settings: AsciiArtHeadingSettings = DEFAULT_SETTINGS;
  private styleEl: HTMLStyleElement | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    // Register the code block processor for ascii-art
    this.registerMarkdownCodeBlockProcessor(
      "ascii-art",
      this.processAsciiArtBlock.bind(this)
    );

    // Add settings tab
    this.addSettingTab(new AsciiArtHeadingSettingTab(this.app, this));

    // Apply initial styles
    this.updateStyles();
  }

  onunload(): void {
    // Remove dynamic styles
    if (this.styleEl) {
      this.styleEl.remove();
      this.styleEl = null;
    }
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  /**
   * Get the CSS colour value based on current settings
   */
  getColourValue(): string {
    switch (this.settings.colourMode) {
      case "accent":
        return "var(--text-accent)";
      case "custom":
        return this.settings.customColour;
      default:
        return "var(--text-normal)";
    }
  }

  /**
   * Validate if a string is a valid hex colour
   */
  isValidHexColour(colour: string): boolean {
    return /^#[0-9A-Fa-f]{6}$/.test(colour) || /^#[0-9A-Fa-f]{3}$/.test(colour);
  }

  /**
   * Update dynamic CSS based on settings
   */
  updateStyles(): void {
    // Remove existing style element
    if (this.styleEl) {
      this.styleEl.remove();
    }

    // Create new style element
    this.styleEl = document.createElement("style");
    this.styleEl.id = "ascii-art-heading-dynamic-styles";

    const fontSize = FONT_SIZE_OPTIONS[this.settings.fontSize].value;
    const overflow = this.settings.horizontalScroll ? "auto" : "visible";
    const whiteSpace = this.settings.horizontalScroll ? "pre" : "pre-wrap";
    const colour = this.getColourValue();

    let css = `
      .ascii-art-heading-output {
        font-size: ${fontSize} !important;
        overflow-x: ${overflow} !important;
        white-space: ${whiteSpace} !important;
        color: ${colour};
      }
      .ascii-art-heading-container {
        overflow-x: ${overflow} !important;
      }
    `;

    // Full width mode - break out of readable line width
    if (this.settings.fullWidth) {
      css += `
        .ascii-art-heading-container {
          width: 100vw !important;
          max-width: none !important;
          margin-left: calc(-50vw + 50%) !important;
          margin-right: calc(-50vw + 50%) !important;
          padding-left: 2em !important;
          padding-right: 2em !important;
          box-sizing: border-box !important;
        }
      `;
    }

    this.styleEl.textContent = css;
    document.head.appendChild(this.styleEl);
  }

  /**
   * Parse the code block content to extract parameters
   */
  parseCodeBlock(source: string): ParsedCodeBlock | null {
    const lines = source.trim().split("\n");
    const params: Record<string, string> = {};

    for (const line of lines) {
      const match = line.match(/^(\w+)\s*:\s*(.+)$/);
      if (match) {
        const key = match[1].toLowerCase();
        const value = match[2].trim();
        params[key] = value;
      }
    }

    // Title is required
    if (!params.title) {
      return null;
    }

    const result: ParsedCodeBlock = {
      title: params.title,
    };

    // Parse optional font
    if (params.font) {
      result.font = normaliseFont(params.font);
    }

    // Parse optional alignment (support both British and American spelling)
    if (params.align) {
      const alignLower = params.align.toLowerCase();
      if (alignLower === "left" || alignLower === "right") {
        result.align = alignLower;
      } else if (alignLower === "center" || alignLower === "centre") {
        result.align = "center";
      }
    }

    // Parse optional colour (support both British and American spelling)
    const colourValue = params.colour || params.color;
    if (colourValue) {
      // Support hex colours
      if (this.isValidHexColour(colourValue)) {
        result.colour = colourValue;
      }
      // Support named presets
      else if (colourValue.toLowerCase() === "accent") {
        result.colour = "var(--text-accent)";
      } else if (colourValue.toLowerCase() === "muted") {
        result.colour = "var(--text-muted)";
      } else if (colourValue.toLowerCase() === "warning") {
        result.colour = "var(--text-warning)";
      } else if (colourValue.toLowerCase() === "error") {
        result.colour = "var(--text-error)";
      } else if (colourValue.toLowerCase() === "success") {
        result.colour = "var(--color-green)";
      }
    }

    return result;
  }

  /**
   * Process the ascii-art code block and render ASCII art
   */
  processAsciiArtBlock(
    source: string,
    el: HTMLElement,
    _ctx: MarkdownPostProcessorContext
  ): void {
    const parsed = this.parseCodeBlock(source);

    if (!parsed) {
      // Show error if no title provided
      const errorEl = el.createDiv({ cls: "ascii-art-heading-error" });
      errorEl.createEl("p", {
        text: "Error: 'title' parameter is required",
      });
      errorEl.createEl("pre", {
        text: 'Example:\ntitle: HELLO\nfont: Banner\ncolour: #ff5500',
        cls: "ascii-art-heading-example",
      });
      return;
    }

    // Use specified font or default from settings
    const font = parsed.font || this.settings.defaultFont;
    const alignment = parsed.align || "left";

    // Generate the ASCII art (synchronous with bundled fonts)
    const result = generateAsciiArt(parsed.title, { font });

    // Create container
    const container = el.createDiv({ cls: "ascii-art-heading-container" });

    // Apply alignment class
    container.addClass(`ascii-art-align-${alignment}`);

    // Create pre element for ASCII art
    const preEl = container.createEl("pre", {
      cls: "ascii-art-heading-output",
    });

    // Apply colour - per-block override takes precedence, otherwise use default
    const colourToApply = parsed.colour || this.getColourValue();
    preEl.style.color = colourToApply;

    if (result.success) {
      preEl.textContent = result.output;
    } else {
      // Show error but still display the text
      preEl.textContent = result.output;
      container.createEl("small", {
        text: result.error,
        cls: "ascii-art-heading-warning",
      });
    }

    // Optionally show font name
    if (this.settings.showFontName) {
      container.createEl("small", {
        text: `Font: ${font}`,
        cls: "ascii-art-heading-font-label",
      });
    }
  }
}
