import { media } from "./media";
import { articles } from "./sections";

// Keys match page IDs. Use public paths, e.g. /files/... for approved originals.
type Asset = { preview?: string; url?: string; format?: string; size?: string };
export const assets: Record<string, Asset> = {};
export const materials = [
  { id: "all", title: "Все материалы", category: "Комплекты" },
  { id: "identity", title: "Комплект фирменного стиля", category: "Комплекты" },
  { id: "events", title: "Комплект для мероприятий", category: "Комплекты" },
  ...articles
    .filter((a) => a.i === 2)
    .map((a) => ({ ...a, category: "Стиль" })),
  ...media.map((a) => ({ ...a, category: "Носители" })),
];

// Coordinates and type sizes are in natural image pixels. Width is in mm.
export type DocumentTemplate = {
  background: string;
  widthMM: number;
  slots: Record<
    string,
    { x: number; y: number; px: number; maxWidth: number; color: string }
  >;
};
export const documents: Record<string, DocumentTemplate> = {};
