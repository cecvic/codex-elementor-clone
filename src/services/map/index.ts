import { DomSnapshot } from "../../types/dom.js";
import { LayoutTree } from "../../types/layout.js";
import { BlockClassification } from "../../types/classification.js";
import { StylePalette } from "../capture/styles.js";

export interface ElementorPage {
  type: "page";
  version: string;
  content: ElementorElement[];
}

interface ElementorElement {
  id: string;
  elType: "section" | "column" | "widget";
  isInner?: boolean;
  widgetType?: string;
  settings: Record<string, unknown>;
  elements?: ElementorElement[];
}

export function mapToElementor(
  dom: DomSnapshot,
  layout: LayoutTree,
  classifications: BlockClassification[],
  palette: StylePalette
): ElementorPage {
  const elementMap = new Map(dom.elements.map((el) => [el.id, el]));
  const classificationMap = new Map(classifications.map((item) => [item.blockId, item]));

  const content: ElementorElement[] = layout.sections.map((section, sectionIndex) => {
    const columns: ElementorElement[] = section.columns.map((column, columnIndex) => {
      const widgets: ElementorElement[] = column.blocks.map((block, blockIndex) => {
        const classification = classificationMap.get(block.id);
        const element = elementMap.get(block.elementIds[0]);
        return createWidget(element, classification, sectionIndex, columnIndex, blockIndex);
      });

      return {
        id: makeId(`col_${sectionIndex}_${columnIndex}`),
        elType: "column",
        settings: {
          _column_size: Math.round(100 / Math.max(section.columns.length, 1)),
        },
        elements: widgets,
      } as ElementorElement;
    });

    return {
      id: makeId(`section_${sectionIndex}`),
      elType: "section",
      settings: {
        content_width: "boxed",
        padding: { unit: "px", top: 60, right: 0, bottom: 60, left: 0 }
      },
      elements: columns,
    } as ElementorElement;
  });

  return {
    type: "page",
    version: "0.4",
    content,
  };
}

function createWidget(
  element: DomSnapshot["elements"][number] | undefined,
  classification: BlockClassification | undefined,
  sectionIndex: number,
  columnIndex: number,
  blockIndex: number
): ElementorElement {
  const label = classification?.label ?? "text-block";

  if (label === "button") {
    return createElement("button", {
      text: element?.text ?? "Button",
      link: { url: element?.attributes.href ?? "#" },
    }, sectionIndex, columnIndex, blockIndex);
  }

  if (label === "image-block") {
    return createElement("image", {
      image: { url: element?.attributes.src ?? "" },
      size: "full",
    }, sectionIndex, columnIndex, blockIndex);
  }

  if (label === "section-title" || label === "hero-heading") {
    return createElement("heading", { title: element?.text ?? "" }, sectionIndex, columnIndex, blockIndex);
  }

  if (label === "icon-list") {
    return createElement("icon-list", { icon_list: buildIconList(element) }, sectionIndex, columnIndex, blockIndex);
  }

  if (label === "contact-form") {
    return createElement("shortcode", { shortcode: "[contact-form-placeholder]" }, sectionIndex, columnIndex, blockIndex);
  }

  return createElement("text-editor", { editor: element?.text ?? "" }, sectionIndex, columnIndex, blockIndex);
}

function createElement(
  widgetType: string,
  settings: Record<string, unknown>,
  sectionIndex: number,
  columnIndex: number,
  blockIndex: number
): ElementorElement {
  return {
    id: makeId(`${widgetType}_${sectionIndex}_${columnIndex}_${blockIndex}`),
    elType: "widget",
    widgetType,
    settings,
  };
}

function buildIconList(element: DomSnapshot["elements"][number] | undefined) {
  if (!element?.text) return [];
  const items = element.text.split("\n").map((text) => text.trim()).filter(Boolean);
  return items.map((text, index) => ({
    _id: makeId(`icon_${index}`),
    text,
    selected_icon: { value: "fas fa-check", library: "fa-solid" },
  }));
}

function makeId(seed: string) {
  return seed.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20) + Math.random().toString(36).slice(2, 6);
}
