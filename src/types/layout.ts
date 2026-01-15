export interface LayoutBlock {
  id: string;
  elementIds: string[];
  bbox: [number, number, number, number];
}

export interface LayoutColumn {
  id: string;
  blocks: LayoutBlock[];
}

export interface LayoutSection {
  id: string;
  columns: LayoutColumn[];
  bbox: [number, number, number, number];
}

export interface LayoutTree {
  sections: LayoutSection[];
}
