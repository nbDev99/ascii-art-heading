import figlet from "figlet";

// Import fonts directly to bundle them
import Standard from "figlet/importable-fonts/Standard.js";
import Banner from "figlet/importable-fonts/Banner.js";
import Big from "figlet/importable-fonts/Big.js";
import Slant from "figlet/importable-fonts/Slant.js";
import Small from "figlet/importable-fonts/Small.js";
import Block from "figlet/importable-fonts/Block.js";
import Doom from "figlet/importable-fonts/Doom.js";
import Lean from "figlet/importable-fonts/Lean.js";
import Mini from "figlet/importable-fonts/Mini.js";
import Script from "figlet/importable-fonts/Script.js";
import Shadow from "figlet/importable-fonts/Shadow.js";
import Graffiti from "figlet/importable-fonts/Graffiti.js";
import Ogre from "figlet/importable-fonts/Ogre.js";
import Poison from "figlet/importable-fonts/Poison.js";
import Roman from "figlet/importable-fonts/Roman.js";
import Speed from "figlet/importable-fonts/Speed.js";
import Straight from "figlet/importable-fonts/Straight.js";

// Register fonts with figlet
figlet.parseFont("Standard", Standard);
figlet.parseFont("Banner", Banner);
figlet.parseFont("Big", Big);
figlet.parseFont("Slant", Slant);
figlet.parseFont("Small", Small);
figlet.parseFont("Block", Block);
figlet.parseFont("Doom", Doom);
figlet.parseFont("Lean", Lean);
figlet.parseFont("Mini", Mini);
figlet.parseFont("Script", Script);
figlet.parseFont("Shadow", Shadow);
figlet.parseFont("Graffiti", Graffiti);
figlet.parseFont("Ogre", Ogre);
figlet.parseFont("Poison", Poison);
figlet.parseFont("Roman", Roman);
figlet.parseFont("Speed", Speed);
figlet.parseFont("Straight", Straight);

// Available fonts (bundled)
export const AVAILABLE_FONTS = [
  "Standard",
  "Banner",
  "Big",
  "Slant",
  "Small",
  "Block",
  "Doom",
  "Lean",
  "Mini",
  "Script",
  "Shadow",
  "Graffiti",
  "Ogre",
  "Poison",
  "Roman",
  "Speed",
  "Straight",
] as const;

export type AvailableFont = typeof AVAILABLE_FONTS[number];
export type Alignment = "left" | "center" | "right";

export interface AsciiOptions {
  font?: string;
  horizontalLayout?: figlet.KerningMethods;
  verticalLayout?: figlet.KerningMethods;
}

export interface GenerateResult {
  success: boolean;
  output: string;
  error?: string;
}

/**
 * Generate ASCII art from text using figlet (synchronous with bundled fonts)
 */
export function generateAsciiArt(
  text: string,
  options: AsciiOptions = {}
): GenerateResult {
  const font = normaliseFont(options.font || "Standard");

  try {
    const result = figlet.textSync(text, {
      font: font as figlet.Fonts,
      horizontalLayout: options.horizontalLayout || "default",
      verticalLayout: options.verticalLayout || "default",
    });

    return {
      success: true,
      output: result,
    };
  } catch (err) {
    // Try fallback to Standard if specified font fails
    if (font !== "Standard") {
      try {
        const fallbackResult = figlet.textSync(text, { font: "Standard" });
        return {
          success: true,
          output: fallbackResult,
        };
      } catch {
        // Fall through to error
      }
    }

    return {
      success: false,
      output: text,
      error: `Failed to generate ASCII art: ${err instanceof Error ? err.message : "Unknown error"}`,
    };
  }
}

/**
 * Check if a font is available
 */
export function isFontAvailable(fontName: string): boolean {
  return AVAILABLE_FONTS.some(
    (f) => f.toLowerCase() === fontName.toLowerCase()
  );
}

/**
 * Get the correctly cased font name
 */
export function normaliseFont(fontName: string): AvailableFont {
  const found = AVAILABLE_FONTS.find(
    (f) => f.toLowerCase() === fontName.toLowerCase()
  );
  return found || "Standard";
}

/**
 * Align ASCII art text
 */
export function alignAsciiArt(
  asciiArt: string,
  alignment: Alignment,
  containerWidth?: number
): string {
  if (alignment === "left" || !containerWidth) {
    return asciiArt;
  }

  const lines = asciiArt.split("\n");
  const maxLineLength = Math.max(...lines.map((l) => l.length));

  return lines
    .map((line) => {
      const padding =
        alignment === "center"
          ? Math.floor((containerWidth - maxLineLength) / 2)
          : containerWidth - maxLineLength;

      if (padding > 0) {
        return " ".repeat(padding) + line;
      }
      return line;
    })
    .join("\n");
}
