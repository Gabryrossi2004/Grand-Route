type Point = { x: number; y: number };
type Area = Point & { width: number; height: number };
declare const logic: {
  BOX: number;
  PANEL_W: number;
  PANEL_H: number;
  LARGE_W: number;
  LARGE_H: number;
  HOME: string;
  keepInside: (box: Point, area: Area) => Point;
  cornerOf: (area: Area) => Point;
  placement: (box: Point, area: Area) => { above: boolean; left: boolean };
  openBounds: (box: Point, area: Area, large?: boolean) => Area;
  pageUrl: (origin: string, path: unknown) => string | null;
  externalUrl: (raw: string) => string | null;
  whereIs: (origin: string, raw: string) => "zefiro" | "gestionale" | "sito" | "fuori";
};
export = logic;
