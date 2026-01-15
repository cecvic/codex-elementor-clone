export interface DomElement {
  id: string;
  tag: string;
  text?: string;
  attributes: Record<string, string>;
  bbox: [number, number, number, number];
  styles: {
    fontFamily?: string;
    fontSize?: string;
    fontWeight?: string;
    color?: string;
    backgroundColor?: string;
    textAlign?: string;
  };
}

export interface DomSnapshot {
  url: string;
  elements: DomElement[];
}
