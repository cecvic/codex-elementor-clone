import { DomSnapshot } from "../../types/dom.js";
import { LayoutBlock, LayoutColumn, LayoutSection, LayoutTree } from "../../types/layout.js";

const SECTION_GAP = 120;
const COLUMN_GAP = 80;
const SECTION_LIMIT = 15;

export function segmentLayout(dom: DomSnapshot): LayoutTree {
  const elements = dom.elements
    .map((el) => ({ id: el.id, bbox: el.bbox }))
    .sort((a, b) => a.bbox[1] - b.bbox[1]);

  const sections: LayoutSection[] = [];
  let current: LayoutSection | null = null;
  let sectionIndex = 0;

  for (const element of elements) {
    if (!current) {
      current = createSection(sectionIndex++, element.bbox);
      current.columns = [];
      sections.push(current);
    } else {
      const lastY = current.bbox[1] + current.bbox[3];
      if (element.bbox[1] - lastY > SECTION_GAP && sections.length < SECTION_LIMIT) {
        current = createSection(sectionIndex++, element.bbox);
        current.columns = [];
        sections.push(current);
      } else {
        expandBBox(current.bbox, element.bbox);
      }
    }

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
