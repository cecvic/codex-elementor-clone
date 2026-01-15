import OpenAI from "openai";
import { DomSnapshot } from "../../types/dom.js";
import { LayoutTree } from "../../types/layout.js";
import { BlockClassification } from "../../types/classification.js";

const CONFIDENCE_THRESHOLD = 0.7;

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export async function classifyBlocks(dom: DomSnapshot, layout: LayoutTree): Promise<BlockClassification[]> {
  const elementMap = new Map(dom.elements.map((el) => [el.id, el]));
  const classifications: BlockClassification[] = [];

  for (const section of layout.sections) {
    for (const column of section.columns) {
      for (const block of column.blocks) {
        const element = elementMap.get(block.elementIds[0]);
        if (!element) continue;
        const base = ruleClassify(element);
        if (base.confidence >= CONFIDENCE_THRESHOLD || !client || process.env.CLASSIFIER_MODE === "rules") {
          classifications.push({ blockId: block.id, ...base });
        } else {
          const llm = await llmClassify(element);
          classifications.push({ blockId: block.id, ...llm });
        }
      }
    }
  }

  return classifications;
}

function ruleClassify(element: DomSnapshot["elements"][number]): { label: string; confidence: number } {
  if (element.tag === "img") {
    return { label: "image-block", confidence: 0.8 };
  }
  if (element.tag === "button" || (element.tag === "a" && hasButtonStyle(element))) {
    return { label: "button", confidence: 0.75 };
  }
  if (element.tag === "h1") {
    return { label: "hero-heading", confidence: 0.8 };
  }
  if (["h2", "h3", "h4", "h5", "h6"].includes(element.tag)) {
    return { label: "section-title", confidence: 0.7 };
  }
  if (element.tag === "p") {
    return { label: "text-block", confidence: 0.7 };
  }
  const size = parseFontSize(element.styles.fontSize);
  const weight = parseFontWeight(element.styles.fontWeight);
  if (size >= 32 && weight >= 600) {
    return { label: "hero-heading", confidence: 0.6 };
  }
  if (size >= 22 && weight >= 600) {
    return { label: "section-title", confidence: 0.6 };
  }
  if (element.tag === "form") {
    return { label: "contact-form", confidence: 0.7 };
  }
  if (element.tag === "ul" || element.tag === "ol") {
    return { label: "icon-list", confidence: 0.55 };
  }
  return { label: "text-block", confidence: 0.4 };
}

function hasButtonStyle(element: DomSnapshot["elements"][number]) {
  const background = element.styles.backgroundColor ?? "";
  return background !== "rgba(0, 0, 0, 0)" && background !== "transparent";
}

function parseFontSize(value: string | undefined) {
  if (!value) return 0;
  const match = value.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function parseFontWeight(value: string | undefined) {
  if (!value) return 0;
  const numeric = Number(value);
  return Number.isNaN(numeric) ? 0 : numeric;
}

async function llmClassify(element: DomSnapshot["elements"][number]): Promise<{ label: string; confidence: number }> {
  if (!client) return { label: "text-block", confidence: 0.4 };

  const response = await client.chat.completions.create({
    model: "gpt-4o-2024-08-06",
    messages: [
      {
        role: "system",
        content:
          "Classify a webpage block into one label from: hero-heading, section-title, text-block, button, image-block, icon-list, cta, testimonial, cards-grid, logo-row, gallery, video, contact-form. Return JSON with label and confidence (0-1).",
      },
      {
        role: "user",
        content: JSON.stringify({ tag: element.tag, text: element.text, styles: element.styles, attributes: element.attributes }),
      },
    ],
    temperature: 0.2,
  });

  const message = response.choices[0]?.message?.content ?? "";
  try {
    const parsed = JSON.parse(message);
    if (typeof parsed.label === "string" && typeof parsed.confidence === "number") {
      return { label: parsed.label, confidence: parsed.confidence };
    }
  } catch {
    return { label: "text-block", confidence: 0.4 };
  }

  return { label: "text-block", confidence: 0.4 };
}
