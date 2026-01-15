import { DomSnapshot } from "../../types/dom.js";
import { LayoutBlock, LayoutColumn, LayoutSection, LayoutTree } from "../../types/layout.js";

const SECTION_GAP = 180;
const COLUMN_GAP = 120;
const SECTION_LIMIT = 15;

export function segmentLayout(dom: DomSnapshot): LayoutTree {
  const containerSections = dom.elements
    .filter((el) => el.tag === "section" && el.attributes.class?.includes("elementor-section"))
    .map((el) => ({ id: el.id, bbox: el.bbox }))
    .sort((a, b) => a.bbox[1] - b.bbox[1]);

  const containerIds = new Set(containerSections.map((section) => section.id));
  const elements = dom.elements
    .filter((el) => !containerIds.has(el.id))
    .map((el) => ({ id: el.id, bbox: el.bbox }))
    .sort((a, b) => a.bbox[1] - b.bbox[1]);

  if (containerSections.length > 0) {
    const sections = containerSections.map((section, index) => createSection(index, section.bbox));

    for (const element of elements) {
      const block: LayoutBlock = { id: `block_${element.id}`, elementIds: [element.id], bbox: element.bbox };
      const target = findSectionByBBox(sections, element.bbox) ?? sections[sections.length - 1];
      addBlockToColumns(target, block);
    }

    return { sections };
  }

  const sections: LayoutSection[] = [];
  let current: LayoutSection | null = null;
  let sectionIndex = 0;
  let lastBottom = 0;

  for (const element of elements) {
    const elementTop = element.bbox[1];
    const elementBottom = element.bbox[1] + element.bbox[3];

    if (!current) {
      current = createSection(sectionIndex++, element.bbox);
      current.columns = [];
      sections.push(current);
    } else if (elementTop - lastBottom > SECTION_GAP && sections.length < SECTION_LIMIT) {
      current = createSection(sectionIndex++, element.bbox);
      current.columns = [];
      sections.push(current);
    }

    expandBBox(current.bbox, element.bbox);
    lastBottom = Math.max(lastBottom, elementBottom);

    const block: LayoutBlock = { id: `block_${element.id}`, elementIds: [element.id], bbox: element.bbox };
    addBlockToColumns(current!, block);
  }

  return { sections };
}

function createSection(index: number, bbox: [number, number, number, number]): LayoutSection {
  return {
    id: `section_${index}`,
    bbox: [...bbox],
    columns: [],
  };
}

function addBlockToColumns(section: LayoutSection, block: LayoutBlock) {
  const blockCenterX = block.bbox[0] + block.bbox[2] / 2;
  let column = section.columns.find((col) => {
    const colBBox = col.blocks[0]?.bbox;
    if (!colBBox) return false;
    const colCenterX = colBBox[0] + colBBox[2] / 2;
    return Math.abs(blockCenterX - colCenterX) < COLUMN_GAP;
  });

  if (!column) {
    column = { id: `col_${section.columns.length}`, blocks: [] } as LayoutColumn;
    section.columns.push(column);
  }

  column.blocks.push(block);
}

function findSectionByBBox(sections: LayoutSection[], bbox: [number, number, number, number]) {
  const centerY = bbox[1] + bbox[3] / 2;
  return sections.find((section) => centerY >= section.bbox[1] && centerY <= section.bbox[1] + section.bbox[3]);
}

function expandBBox(target: [number, number, number, number], bbox: [number, number, number, number]) {
  const [x, y, w, h] = target;
  const [bx, by, bw, bh] = bbox;
  const minX = Math.min(x, bx);
  const minY = Math.min(y, by);
  const maxX = Math.max(x + w, bx + bw);
  const maxY = Math.max(y + h, by + bh);
  target[0] = minX;
  target[1] = minY;
  target[2] = maxX - minX;
  target[3] = maxY - minY;
}
