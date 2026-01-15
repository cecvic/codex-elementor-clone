import { DomSnapshot } from "../../types/dom.js";

export interface StylePalette {
  fonts: string[];
  colors: string[];
}

const normalizeColor = (color: string | undefined) => {
  if (!color) return undefined;
  if (color === "transparent") return undefined;
  return color.replace(/\s+/g, " ").trim();
};

export function extractPalette(dom: DomSnapshot): StylePalette {
  const fontCounts = new Map<string, number>();
  const colorCounts = new Map<string, number>();

  dom.elements.forEach((el) => {
    if (el.styles.fontFamily) {
      const font = el.styles.fontFamily.split(",")[0]?.replace(/['\"]/g, "").trim();
      if (font) fontCounts.set(font, (fontCounts.get(font) ?? 0) + 1);
    }
    const color = normalizeColor(el.styles.color);
    if (color) colorCounts.set(color, (colorCounts.get(color) ?? 0) + 1);
  });

  const fonts = Array.from(fontCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([font]) => font);

  const colors = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([color]) => color);

  return { fonts, colors };
}
