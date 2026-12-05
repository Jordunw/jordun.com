// Types for itemvalue.js, the item-value engine copied from deadlock-analysis (dla/itemvalue.js) by the exporter.
import type { Meta, Row, V } from "./types";

export type IVResult = { rows: Row[]; meta: Meta };
export type IVEngine = {
  ref(stage: string, hero?: V): { describe(): Record<string, number> };
  run(hero: number | null, pricing: string): IVResult;
};
declare const IV: {
  CHANNELS: string[];
  Engine: new (inputs: V, overrides?: V) => IVEngine;
  run(inputs: V, opts?: { hero?: number | null; pricing?: string; overrides?: V }): IVResult;
};
export default IV;
