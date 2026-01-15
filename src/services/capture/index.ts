import { promises as fs } from "fs";
import path from "path";
import { chromium } from "playwright";
import { DomSnapshot } from "../../types/dom.js";

const TARGET_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "img",
  "a",
  "ul",
  "ol",
  "div",
  "span",
  "section",
  "button",
  "form",
];

export interface CaptureResult {
  dom: DomSnapshot;
  htmlPath: string;
  screenshotPath: string;
  assetsPath: string;
}

export async function capturePage(url: string, jobDir: string): Promise<CaptureResult> {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  const html = await page.content();

  const screenshotPath = path.join(jobDir, "screenshot.png");
  await page.screenshot({ path: screenshotPath, fullPage: true });

  const dom = await page.evaluate((tags) => {
    const elements: DomSnapshot["elements"] = [];
    const nodes = Array.from(document.querySelectorAll(tags.join(",")));

    const seen = new Set<string>();
    const viewportHeight = window.innerHeight;

    const leafSelectors = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "img", "button", "ul", "ol", "a", "form"].join(",");

    nodes.forEach((node, index) => {
      const rect = node.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      if (rect.height > viewportHeight * 2) return;

      const tag = (node as HTMLElement).tagName.toLowerCase();
      const style = window.getComputedStyle(node as HTMLElement);
      if (style.display === "none" || style.visibility === "hidden") return;
      if ((node as HTMLElement).closest("nav")) return;

      const isElementorSection = tag === "section" && (node as HTMLElement).classList.contains("elementor-section");
      if (!isElementorSection && ["div", "section"].includes(tag) && node.querySelector(leafSelectors)) return;

      const text = (node as HTMLElement).innerText?.trim();
      const allowEmpty = ["img", "form"].includes(tag);
      if (!text && !allowEmpty) return;

      if (tag === "span" && (node as HTMLElement).closest("a, button")) return;

      if (tag === "a") {
        const background = style.backgroundColor ?? "";
        const hasButtonStyle = background !== "rgba(0, 0, 0, 0)" && background !== "transparent";
        if (!hasButtonStyle) return;
      }

      const key = `${tag}-${rect.x}-${rect.y}-${rect.width}-${rect.height}-${text ?? ""}`;
      if (seen.has(key)) return;
      seen.add(key);

      elements.push({
        id: `el_${index}`,
        tag,
        text: text ?? undefined,
        attributes: Array.from(node.attributes).reduce((acc, attr) => {
          acc[attr.name] = attr.value;
          return acc;
        }, {} as Record<string, string>),
        bbox: [rect.x, rect.y, rect.width, rect.height],
        styles: {
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          color: style.color,
          backgroundColor: style.backgroundColor,
          textAlign: style.textAlign,
        },
      });
    });

    return { url: window.location.href, elements };
  }, TARGET_TAGS);

  await browser.close();

  const htmlPath = path.join(jobDir, "page.html");
  await fs.writeFile(htmlPath, html);

  const assetsPath = path.join(jobDir, "assets");
  await fs.mkdir(assetsPath, { recursive: true });

  return { dom, htmlPath, screenshotPath, assetsPath };
}
